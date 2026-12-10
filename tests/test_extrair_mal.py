"""Testa o extrator contra um servidor local. Não usa rede externa nem credencial real."""
import json, sys, tempfile, threading, unittest
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "etl"))
import extrair_mal as m

SEGREDO = "id-de-teste-nao-real"
OK = {"id": 1, "title": "x", "num_episodes": 12, "mean": 7.5, "num_list_users": 100, "num_scoring_users": 60,
      "statistics": {"status": {"watching": "7", "completed": "35", "on_hold": "2", "dropped": "12", "plan_to_watch": "9"}},
      "related_anime": [{"node": {"id": 2, "title": "y"}, "relation_type": "sequel"}]}


class Servidor(BaseHTTPRequestHandler):
    roteiro, vistos = {}, []

    def do_GET(self):
        i = int(self.path.split("?")[0].rsplit("/", 1)[1])
        Servidor.vistos.append((i, self.path, self.headers.get("X-MAL-CLIENT-ID")))
        fila = Servidor.roteiro.get(i, [(200, {}, OK)])
        cod, cab, corpo = fila.pop(0) if len(fila) > 1 else fila[0]
        self.send_response(cod)
        for k, v in cab.items():
            self.send_header(k, v)
        self.end_headers()
        self.wfile.write((corpo if isinstance(corpo, str) else json.dumps({**corpo, "id": i})).encode())

    def log_message(self, *a):
        pass


class Testes(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.s = HTTPServer(("127.0.0.1", 0), Servidor)
        threading.Thread(target=cls.s.serve_forever, daemon=True).start()
        cls.base = f"http://127.0.0.1:{cls.s.server_port}/v2/anime"

    @classmethod
    def tearDownClass(cls):
        cls.s.shutdown()
        cls.s.server_close()

    def setUp(self):
        Servidor.roteiro, Servidor.vistos = {}, []
        self.pausas, self.linhas = [], []
        self.dir = tempfile.TemporaryDirectory()
        self.addCleanup(self.dir.cleanup)
        self.cache = Path(self.dir.name) / "c"

    def buscar(self, i):
        return m.buscar(i, SEGREDO, self.base, self.pausas.append)

    def extrair(self, ids):
        return m.extrair(ids, SEGREDO, self.cache, self.base, self.pausas.append, log=lambda x: self.linhas.append(str(x)))

    def test_contagens_viram_inteiros_e_relacoes_sao_lidas(self):
        r = self.buscar(1)
        self.assertEqual(r["status"], {"watching": 7, "completed": 35, "on_hold": 2, "dropped": 12, "plan_to_watch": 9})
        self.assertEqual(r["relacionados"], [{"id": 2, "tipo": "sequel"}])

    def test_credencial_so_no_cabecalho(self):
        self.extrair([1])
        _, caminho, cab = Servidor.vistos[0]
        self.assertEqual(cab, SEGREDO)
        self.assertNotIn(SEGREDO, caminho)
        self.assertNotIn(SEGREDO, (self.cache / "1.json").read_text(encoding="utf-8"))
        self.assertNotIn(SEGREDO, " ".join(self.linhas))

    def test_429_respeita_retry_after(self):
        Servidor.roteiro[1] = [(429, {"Retry-After": "7"}, "x"), (200, {}, OK)]
        self.assertIsNotNone(self.buscar(1))
        self.assertTrue(7 <= self.pausas[0] < 8)

    def test_500_tenta_de_novo_com_backoff_crescente(self):
        Servidor.roteiro[1] = [(500, {}, "x"), (503, {}, "x"), (200, {}, OK)]
        self.assertIsNotNone(self.buscar(1))
        self.assertEqual(len(self.pausas), 2)
        self.assertTrue(0.5 <= self.pausas[0] <= 1.5 and 1 <= self.pausas[1] <= 3)

    def test_404_vira_ausente_e_nao_repete(self):
        Servidor.roteiro[1] = [(404, {}, "x")]
        self.assertEqual(self.extrair([1])["ausentes"], 1)
        self.assertEqual(len(Servidor.vistos), 1)
        self.extrair([1])
        self.assertEqual(len(Servidor.vistos), 1)

    def test_401_e_403_param_na_hora(self):
        for cod in (401, 403):
            Servidor.vistos = []
            Servidor.roteiro[1] = [(cod, {}, "x")]
            with self.assertRaises(m.Parar):
                self.extrair([1, 2, 3])
            self.assertEqual(len(Servidor.vistos), 1)

    def test_redirecionamento_nao_leva_a_credencial(self):
        Servidor.roteiro[1] = [(302, {"Location": f"{self.base}/99"}, "x")]
        with self.assertRaises(m.Parar):
            self.buscar(1)
        self.assertEqual([v[0] for v in Servidor.vistos], [1])

    def test_retoma_do_cache(self):
        self.extrair([1, 2])
        r = self.extrair([1, 2, 3])
        self.assertEqual((r["ja_no_cache"], r["baixados"], len(Servidor.vistos)), (2, 1, 3))

    def test_resposta_incompleta_nao_entra_no_cache(self):
        Servidor.roteiro[1] = [(200, {}, {"id": 1, "statistics": {"status": {"completed": "1"}}})]
        self.assertEqual(self.extrair([1])["falhos"], 1)
        self.assertFalse((self.cache / "1.json").exists())

    def test_falhas_seguidas_param(self):
        for i in range(1, 10):
            Servidor.roteiro[i] = [(500, {}, "x")]
        with self.assertRaises(m.Parar):
            self.extrair(list(range(1, 10)))
        self.assertEqual(len({v[0] for v in Servidor.vistos}), m.FALHAS_SEGUIDAS)

    def test_intervalo_entre_chamadas(self):
        self.extrair([1, 2, 3])
        self.assertEqual(self.pausas, [m.INTERVALO] * 3)


if __name__ == "__main__":
    unittest.main()
