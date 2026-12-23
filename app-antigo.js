const form = document.getElementById("formCobranca");
const lista = document.getElementById("listaCobrancas");
const pesquisa = document.getElementById("pesquisa");

let cobrancas = JSON.parse(localStorage.getItem("cobrancas")) || [];
let filtroAtual = "todas";

function filtrar(tipo) {
  filtroAtual = tipo;
  mostrarCobrancas();
}

function dinheiro(valor) {
  return valor.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL"
  });
}

function salvar() {
  localStorage.setItem("cobrancas", JSON.stringify(cobrancas));
}

function atualizarPainel() {

  const pendentes = cobrancas.filter(c => !c.pago);
  const recebidas = cobrancas.filter(c => c.pago);
  const hoje = new Date().toISOString().slice(0, 10);

  const total = pendentes.reduce((soma, c) => soma + c.valor, 0);
  const atrasado = pendentes
    .filter(c => c.vencimento < hoje)
    .reduce((soma, c) => soma + c.valor, 0);
  const recebido = recebidas.reduce((soma, c) => soma + c.valor, 0);

  document.getElementById("totalReceber").textContent = dinheiro(total);
  document.getElementById("totalAtrasado").textContent = dinheiro(atrasado);
  document.getElementById("totalRecebido").textContent = dinheiro(recebido);
}

function mostrarCobrancas() {
  const termo = pesquisa.value.toLowerCase();

const filtradas = cobrancas.filter(c => {
  const correspondeNome = c.nome.toLowerCase().includes(termo);

  const correspondeFiltro =
    filtroAtual === "todas" ||
    (filtroAtual === "pendentes" && !c.pago) ||
    (filtroAtual === "pagas" && c.pago);

  return correspondeNome && correspondeFiltro;
});

  lista.innerHTML = "";

  if (filtradas.length === 0) {
    lista.innerHTML = '<p class="vazio">Nenhuma cobrança encontrada.</p>';
  }

  filtradas.forEach(c => {
    const item = document.createElement("div");
    item.className = "cobranca";

    const situacao = c.pago
      ? "Paga"
      : c.vencimento < new Date().toISOString().slice(0, 10)
        ? "Atrasada"
        : "Pendente";

    item.innerHTML = `
      <div class="dados-cobranca">
        <strong>${escapar(c.nome)}</strong>
        <span>${dinheiro(c.valor)}</span>
        <small>Vencimento: ${c.vencimento}</small>
        <small>Situação: ${situacao}</small>
        ${c.pago && c.dataPagamento
  ? `<small>Pagamento recebido em: ${new Date(c.dataPagamento).toLocaleDateString("pt-BR")}</small>`
  : ""}
        ${c.telefone ? `<small>Telefone: ${escapar(c.telefone)}</small>` : ""}
        ${c.observacoes ? `<small>Observações: ${escapar(c.observacoes)}</small>` : ""}
      </div>

    <div class="acoes">
  <button onclick="editarCobranca('${c.id}')">Editar</button>
  ${!c.pago ? `<button onclick="marcarPago('${c.id}')">Marcar como paga</button>` : ""}
  <button class="excluir" onclick="excluirCobranca('${c.id}')">Excluir</button>
</div>
    `;

    lista.appendChild(item);
  });

atualizarPainel();
  mostrarHistorico();
}

function escapar(texto) {
  return String(texto).replace(/[&<>"']/g, caractere => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[caractere]);
}

form.addEventListener("submit", function(evento) {
  evento.preventDefault();

  const cobranca = {
    id: crypto.randomUUID(),
    nome: document.getElementById("nome").value.trim(),
    valor: Number(document.getElementById("valor").value),
    vencimento: document.getElementById("vencimento").value,
    telefone: document.getElementById("telefone").value.trim(),
    observacoes: document.getElementById("observacoes").value.trim(),
    pago: false
  };

  cobrancas.push(cobranca);
  salvar();
  form.reset();
  mostrarCobrancas();
});

function marcarPago(id) {
  const cobranca = cobrancas.find(c => c.id === id);

  if (cobranca) {
    cobranca.pago = true;
    cobranca.dataPagamento = new Date().toISOString();

    salvar();
    mostrarCobrancas();
  }
}

function excluirCobranca(id) {
  if (confirm("Tem certeza que deseja excluir esta cobrança?")) {
    cobrancas = cobrancas.filter(c => c.id !== id);
    salvar();
    mostrarCobrancas();
  }
}

pesquisa.addEventListener("input", mostrarCobrancas);

mostrarCobrancas();
function editarCobranca(id) {
  const cobranca = cobrancas.find(c => c.id === id);

  if (!cobranca) return;

  const novoNome = prompt("Nome:", cobranca.nome);
  if (novoNome === null) return;

  const novoValor = prompt("Valor:", cobranca.valor);
  if (novoValor === null) return;

  const novoVencimento = prompt("Vencimento (AAAA-MM-DD):", cobranca.vencimento);
  if (novoVencimento === null) return;

  if (!novoNome.trim() || !Number.isFinite(Number(novoValor)) || Number(novoValor) <= 0) {
    alert("Confira o nome e o valor informado.");
    return;
  }

  cobranca.nome = novoNome.trim();
  cobranca.valor = Number(novoValor);
  cobranca.vencimento = novoVencimento;

  salvar();
  mostrarCobrancas();
}
function mostrarHistorico() {
  const historico = document.getElementById("historicoRecebimentos");

  const recebimentos = cobrancas.filter(c => c.pago);

  historico.innerHTML = "";

  if (recebimentos.length === 0) {
    historico.innerHTML =
      '<p class="vazio">Nenhum pagamento recebido.</p>';
    return;
  }

  recebimentos.forEach(c => {
    const item = document.createElement("div");
    item.className = "cobranca";

    const data = c.dataPagamento
      ? new Date(c.dataPagamento).toLocaleDateString("pt-BR")
      : "Data não registrada";

    item.innerHTML = `
      <div class="dados-cobranca">
        <strong>${escapar(c.nome)}</strong>
        <span>${dinheiro(c.valor)}</span>
        <small>Recebido em: ${data}</small>
      </div>
    `;

    historico.appendChild(item);
  });
}
// CONEXÃO COM O SUPABASE
const supabaseClient = window.supabase.createClient(
  "https://lcztiwgazelyvyfeejvz.supabase.co",
  "sb_publishable_Fx0gRlcbohwntHOrrMIqZA_2wudZVz-"
);

// Mostrar ou esconder as telas
function mostrarAplicativo(logado) {
  document.getElementById("telaLogin").hidden = logado;
  document.getElementById("app").hidden = !logado;

  if (logado) {
    mostrarCobrancas();
  }
}

// Criar conta
document.getElementById("btnCadastro").addEventListener("click", async () => {
  const email = document.getElementById("email").value.trim();
  const senha = document.getElementById("senha").value;
  const mensagem = document.getElementById("mensagemLogin");

  if (!email || !senha) {
    mensagem.textContent = "Informe seu e-mail e sua senha.";
    return;
  }

  if (senha.length < 6) {
    mensagem.textContent = "A senha precisa ter pelo menos 6 caracteres.";
    return;
  }

  mensagem.textContent = "Criando sua conta...";

  const { data, error } = await supabaseClient.auth.signUp({
    email,
    password: senha
  });

  if (error) {
    mensagem.textContent = error.message;
    return;
  }

  mensagem.textContent = data.session
    ? "Conta criada! Você já pode acessar."
    : "Conta criada! Verifique seu e-mail para confirmar o cadastro.";
});

// Entrar na conta
document.getElementById("formLogin").addEventListener("submit", async (evento) => {
  evento.preventDefault();

  const email = document.getElementById("email").value.trim();
  const senha = document.getElementById("senha").value;
  const mensagem = document.getElementById("mensagemLogin");

  mensagem.textContent = "Verificando seus dados...";

  const { error } = await supabaseClient.auth.signInWithPassword({
    email,
    password: senha
  });

  if (error) {
    mensagem.textContent = "Não foi possível entrar: " + error.message;
    return;
  }

  mensagem.textContent = "";
});

// Verificar se já existe uma sessão
supabaseClient.auth.onAuthStateChange((evento, session) => {
  mostrarAplicativo(!!session);
});

supabaseClient.auth.getSession().then(({ data }) => {
  mostrarAplicativo(!!data.session);
});