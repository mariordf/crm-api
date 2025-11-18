const express = require("express");
const cors = require("cors");
const axios = require("axios");
require("dotenv").config();

const app = express();

// Porta: Render usa process.env.PORT, local usa 3000
const PORT = process.env.PORT || 3000;

// Middlewares
app.use(
  cors({
    origin: "*", // libera geral (bom pra testes com Lovable)
  })
);
app.use(express.json()); // permite receber JSON no body

// "Banco de dados" em memória (só para testes)
let clientes = [
  {
    id: 1,
    nome: "João da Silva",
    telefone: "5599999999",
    canalPreferido: "whatsapp",
    tags: ["lead", "prioridade-alta"],
    criadoEm: new Date().toISOString(),
  },
  {
    id: 2,
    nome: "Maria Souza",
    telefone: "5598888888",
    canalPreferido: "instagram",
    tags: ["cliente"],
    criadoEm: new Date().toISOString(),
  },
];

let mensagens = [
  {
    id: 1,
    clienteId: 1,
    canal: "whatsapp",
    texto: "Olá, preciso de ajuda com meu pedido.",
    direcao: "entrada", // entrada | saida
    status: "novo", // novo | em-atendimento | concluido
    criadoEm: new Date().toISOString(),
    classificacao: {
      categoria: "suporte",
      sentimento: "neutro",
      prioridade: "media",
    },
  },
  {
    id: 2,
    clienteId: 2,
    canal: "instagram",
    texto: "Vocês atendem sábado?",
    direcao: "entrada",
    status: "novo",
    criadoEm: new Date().toISOString(),
    classificacao: null,
  },
];

let fluxos = [
  {
    id: 1,
    nome: "Fluxo padrão WhatsApp",
    tipo: "ia", // ia | manual
    ativo: true,
    passos: [
      {
        ordem: 1,
        tipo: "mensagem-fixa",
        conteudo: "Olá, sou o assistente virtual, como posso ajudar?",
      },
      { ordem: 2, tipo: "ia", conteudo: "Usar IA para responder dúvidas gerais." },
    ],
    criadoEm: new Date().toISOString(),
  },
];

// Estado mockado do QR (pra Lovable)
let qrState = {
  qr: null, // aqui no futuro você coloca o QR real, se tiver
  status: "ready", // ou "qr_ready" quando houver QR pra escanear
};

// ================== ROTAS BÁSICAS / STATUS ==================

// Teste simples
app.get("/ping", (req, res) => {
  res.json({
    ok: true,
    message: "API do CRM está respondendo!",
  });
});

// Status geral
app.get("/status", (req, res) => {
  res.json({
    ok: true,
    clientes: clientes.length,
    mensagens: mensagens.length,
    fluxos: fluxos.length,
    horaServidor: new Date().toISOString(),
  });
});

// Endpoint de QR para a Lovable
app.get("/qr", (req, res) => {
  // Por enquanto é só mock; depois você pode mudar pra trazer um QR real
  res.json(qrState);
});

// ================== CLIENTES ==================

// Listar clientes
app.get("/clientes", (req, res) => {
  res.json(clientes);
});

// Buscar cliente por ID
app.get("/clientes/:id", (req, res) => {
  const id = Number(req.params.id);
  const cliente = clientes.find((c) => c.id === id);
  if (!cliente) {
    return res.status(404).json({ error: "Cliente não encontrado" });
  }
  res.json(cliente);
});

// Criar cliente
app.post("/clientes", (req, res) => {
  const { nome, telefone, canalPreferido, tags } = req.body;

  if (!nome || !telefone) {
    return res.status(400).json({ error: "Nome e telefone são obrigatórios" });
  }

  const novoId = clientes.length ? clientes[clientes.length - 1].id + 1 : 1;

  const novoCliente = {
    id: novoId,
    nome,
    telefone,
    canalPreferido: canalPreferido || "whatsapp",
    tags: tags || [],
    criadoEm: new Date().toISOString(),
  };

  clientes.push(novoCliente);
  res.status(201).json(novoCliente);
});

// Atualizar cliente
app.put("/clientes/:id", (req, res) => {
  const id = Number(req.params.id);
  const index = clientes.findIndex((c) => c.id === id);

  if (index === -1) {
    return res.status(404).json({ error: "Cliente não encontrado" });
  }

  const { nome, telefone, canalPreferido, tags } = req.body;
  clientes[index] = {
    ...clientes[index],
    nome: nome ?? clientes[index].nome,
    telefone: telefone ?? clientes[index].telefone,
    canalPreferido: canalPreferido ?? clientes[index].canalPreferido,
    tags: tags ?? clientes[index].tags,
  };

  res.json(clientes[index]);
});

// Deletar cliente
app.delete("/clientes/:id", (req, res) => {
  const id = Number(req.params.id);
  const index = clientes.findIndex((c) => c.id === id);

  if (index === -1) {
    return res.status(404).json({ error: "Cliente não encontrado" });
  }

  clientes.splice(index, 1);
  res.status(204).send();
});

// ================== MENSAGENS ==================

// Listar mensagens (com filtros opcionais)
app.get("/mensagens", (req, res) => {
  const { clienteId, status, canal } = req.query;
  let resultado = [...mensagens];

  if (clienteId) {
    resultado = resultado.filter((m) => String(m.clienteId) === String(clienteId));
  }
  if (status) {
    resultado = resultado.filter((m) => m.status === status);
  }
  if (canal) {
    resultado = resultado.filter((m) => m.canal === canal);
  }

  res.json(resultado);
});

// Criar mensagem (saída ou entrada)
app.post("/mensagens", (req, res) => {
  const { clienteId, canal, texto, direcao } = req.body;

  if (!clienteId || !texto) {
    return res.status(400).json({ error: "clienteId e texto são obrigatórios" });
  }

  const cliente = clientes.find((c) => c.id === Number(clienteId));
  if (!cliente) {
    return res.status(404).json({ error: "Cliente não encontrado" });
  }

  const novoId = mensagens.length ? mensagens[mensagens.length - 1].id + 1 : 1;

  const novaMensagem = {
    id: novoId,
    clienteId: Number(clienteId),
    canal: canal || cliente.canalPreferido || "whatsapp",
    texto,
    direcao: direcao || "saida", // por padrão saída
    status: "novo",
    criadoEm: new Date().toISOString(),
    classificacao: null,
  };

  mensagens.push(novaMensagem);
  res.status(201).json(novaMensagem);
});

// Atualizar status da mensagem
app.put("/mensagens/:id/status", (req, res) => {
  const id = Number(req.params.id);
  const { status } = req.body;

  const msgIndex = mensagens.findIndex((m) => m.id === id);
  if (msgIndex === -1) {
    return res.status(404).json({ error: "Mensagem não encontrada" });
  }

  mensagens[msgIndex].status = status || mensagens[msgIndex].status;
  res.json(mensagens[msgIndex]);
});

// Classificar mensagem (categoria, sentimento, prioridade)
app.post("/mensagens/:id/classificar", (req, res) => {
  const id = Number(req.params.id);
  const { categoria, sentimento, prioridade } = req.body;

  const msgIndex = mensagens.findIndex((m) => m.id === id);
  if (msgIndex === -1) {
    return res.status(404).json({ error: "Mensagem não encontrada" });
  }

  mensagens[msgIndex].classificacao = {
    categoria: categoria || "geral",
    sentimento: sentimento || "neutro",
    prioridade: prioridade || "baixa",
  };

  res.json(mensagens[msgIndex]);
});

// ================== WEBHOOK DE ENTRADA (WhatsApp / etc) ==================

// Simula um webhook de plataforma externa enviando mensagem
app.post("/webhook/mensagens", (req, res) => {
  const { telefone, canal, texto } = req.body;

  if (!telefone || !texto) {
    return res.status(400).json({ error: "telefone e texto são obrigatórios" });
  }

  // Procura cliente por telefone, se não existir cria
  let cliente = clientes.find((c) => c.telefone === telefone);
  if (!cliente) {
    const novoId = clientes.length ? clientes[clientes.length - 1].id + 1 : 1;
    cliente = {
      id: novoId,
      nome: `Contato ${telefone}`,
      telefone,
      canalPreferido: canal || "whatsapp",
      tags: ["auto-criado"],
      criadoEm: new Date().toISOString(),
    };
    clientes.push(cliente);
  }

  const novoIdMsg = mensagens.length ? mensagens[mensagens.length - 1].id + 1 : 1;

  const novaMensagem = {
    id: novoIdMsg,
    clienteId: cliente.id,
    canal: canal || cliente.canalPreferido || "whatsapp",
    texto,
    direcao: "entrada",
    status: "novo",
    criadoEm: new Date().toISOString(),
    classificacao: null,
  };

  mensagens.push(novaMensagem);

  res.status(201).json({
    recebido: true,
    cliente,
    mensagem: novaMensagem,
  });
});

// ================== IA (Gemini / ChatGPT / etc) ==================

app.post("/ia/responder", async (req, res) => {
  const { mensagem, contexto, modelo } = req.body;

  const OPENAI_API_KEY = process.env.OPENAI_API_KEY;

  // Modo teste: se não tiver chave, devolve resposta fake
  if (!OPENAI_API_KEY) {
    return res.json({
      modo: "teste",
      resposta: `IA (fake): você mandou "${mensagem}". Aqui entraria a resposta real da IA.`,
      modeloUsado: modelo || "gpt-4.1-mini",
      contextoRecebido: contexto || null,
    });
  }

  try {
    const response = await axios.post(
      "https://api.openai.com/v1/chat/completions",
      {
        model: modelo || "gpt-4.1-mini",
        messages: [
          {
            role: "system",
            content: contexto || "Você é um assistente de atendimento ao cliente.",
          },
          { role: "user", content: mensagem },
        ],
      },
      {
        headers: {
          Authorization: `Bearer ${OPENAI_API_KEY}`,
          "Content-Type": "application/json",
        },
      }
    );

    const textoResposta =
      response.data.choices?.[0]?.message?.content ?? "Não consegui gerar resposta.";

    res.json({
      modo: "producao",
      resposta: textoResposta,
      modeloUsado: modelo || "gpt-4.1-mini",
    });
  } catch (error) {
    console.error("Erro ao chamar IA:", error.response?.data || error.message);
    res.status(500).json({
      error: "Erro ao chamar serviço de IA",
      detalhes: error.response?.data || error.message,
    });
  }
});

// ================== FLUXOS ==================

// Listar fluxos
app.get("/fluxos", (req, res) => {
  res.json(fluxos);
});

// Buscar fluxo por ID
app.get("/fluxos/:id", (req, res) => {
  const id = Number(req.params.id);
  const fluxo = fluxos.find((f) => f.id === id);
  if (!fluxo) {
    return res.status(404).json({ error: "Fluxo não encontrado" });
  }
  res.json(fluxo);
});

// Criar fluxo
app.post("/fluxos", (req, res) => {
  const { nome, tipo, passos, ativo } = req.body;

  if (!nome) {
    return res.status(400).json({ error: "Nome do fluxo é obrigatório" });
  }

  const novoId = fluxos.length ? fluxos[fluxos.length - 1].id + 1 : 1;

  const novoFluxo = {
    id: novoId,
    nome,
    tipo: tipo || "ia",
    ativo: ativo ?? true,
    passos: passos || [],
    criadoEm: new Date().toISOString(),
  };

  fluxos.push(novoFluxo);
  res.status(201).json(novoFluxo);
});

// ================== INICIAR SERVIDOR ==================

app.listen(PORT, () => {
  console.log(`Servidor CRM rodando na porta ${PORT}`);
});
