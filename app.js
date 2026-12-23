const supabaseClient = window.supabase.createClient(
  "https://lcztiwgazelyvyfeejvz.supabase.co",
  "sb_publishable_Fx0gRlcbohwntHOrrMIqZA_2wudZVz-"
);

const form = document.getElementById("formCobranca");
const lista = document.getElementById("listaCobrancas");
const pesquisa = document.getElementById("pesquisa");

let cobrancas = [];
let filtroAtual = "todas";
let usuarioAtual = null;

function dinheiro(valor) {
  return Number(valor || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL"
  });
}

function escapar(texto) {
  return String(texto || "").replace(/[&<>"']/g, caractere => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[caractere]);
}

function dataHoje() {
  const hoje = new Date();
  const ano = hoje.getFullYear();
  const mes = String(hoje.getMonth() + 1).padStart(2, "0");
  const dia = String(hoje.getDate()).padStart(2, "0");
  return `${ano}-${mes}-${dia}`;
}

function formatarData(data) {
  if (!data) return "";
  const partes = data.slice(0, 10).split("-");
  return `${partes[2]}/${partes[1]}/${partes[0]}`;
}

function filtrar(tipo) {
  filtroAtual = tipo;
  mostrarCobrancas();
}

async function carregarCobrancas() {
  const { data, error } = await supabaseClient
    .from("cobrancas")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    alert("Erro ao carregar cobranças: " + error.message);
    return;
  }

  cobrancas = data || [];
  mostrarCobrancas();
}
function atualizarPainel() {
  const pendentes = cobrancas.filter(c => !c.pago);
  const recebidas = cobrancas.filter(c => c.pago);
  const hoje = dataHoje();

  const total = pendentes.reduce(
    (soma, c) => soma + Number(c.valor), 0
  );

  const atrasado = pendentes
    .filter(c => c.vencimento < hoje)
    .reduce((soma, c) => soma + Number(c.valor), 0);

  const recebido = recebidas.reduce(
    (soma, c) => soma + Number(c.valor), 0
  );

  document.getElementById("totalReceber").textContent = dinheiro(total);
  document.getElementById("totalAtrasado").textContent = dinheiro(atrasado);
  document.getElementById("totalRecebido").textContent = dinheiro(recebido);
}atualizarAvisos();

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
      : c.vencimento < dataHoje()
        ? "Atrasada"
        : "Pendente";

    item.innerHTML = `
      <div class="dados-cobranca">
        <strong>${escapar(c.nome)}</strong>
        <span>${dinheiro(c.valor)}</span>
        <small>Vencimento: ${formatarData(c.vencimento)}</small>
        <small>Situação: ${situacao}</small>

        ${c.data_pagamento
          ? `<small>Recebido em: ${new Date(c.data_pagamento).toLocaleDateString("pt-BR")}</small>`
          : ""}

        ${c.telefone
          ? `<small>Telefone: ${escapar(c.telefone)}</small>`
          : ""}

        ${c.observacoes
          ? `<small>Observações: ${escapar(c.observacoes)}</small>`
          : ""}
      </div>

      <div class="acoes">
        <button onclick="editarCobranca('${c.id}')">Editar</button>

        ${!c.pago
          ? `<button onclick="marcarPago('${c.id}')">Marcar como paga</button>`
          : ""}

        <button class="excluir" onclick="excluirCobranca('${c.id}')">
          Excluir
        </button>
      </div>
    `;

    lista.appendChild(item);
  });

  atualizarPainel();
  mostrarHistorico();
}function atualizarAvisos() {
  const area = document.getElementById("avisosVencimento");

  if (!area) return;

  const hoje = dataHoje();

  const avisos = cobrancas
    .filter(c => !c.pago)
    .map(c => {
      const dias = Math.round(
        (new Date(c.vencimento + "T00:00:00") -
         new Date(hoje + "T00:00:00")) / 86400000
      );

      return { ...c, dias };
    })
    .filter(c => c.dias <= 7)
    .sort((a, b) => a.dias - b.dias);

  if (avisos.length === 0) {
    area.innerHTML = "<p>Nenhuma cobrança vencendo nos próximos 7 dias.</p>";
    return;
  }

  area.innerHTML = avisos.map(c => {
    let situacao;

    if (c.dias < 0) {
      situacao = `Atrasada há ${Math.abs(c.dias)} dia(s)`;
    } else if (c.dias === 0) {
      situacao = "Vence hoje";
    } else {
      situacao = `Vence em ${c.dias} dia(s)`;
    }

    return `
      <div class="cobranca">
        <strong>${escapar(c.nome)}</strong>
        <span>${dinheiro(c.valor)}</span>
        <small>${situacao}</small>
      </div>
    `;
  }).join("");
}

function mostrarHistorico() {
  const historico = document.getElementById("historicoRecebimentos");
  const recebimentos = cobrancas.filter(c => c.pago);

  historico.innerHTML = "";

  if (recebimentos.length === 0) {
    historico.innerHTML = '<p class="vazio">Nenhum pagamento recebido.</p>';
    return;
  }

  recebimentos.forEach(c => {
    const item = document.createElement("div");
    item.className = "cobranca";

    const data = c.data_pagamento
      ? new Date(c.data_pagamento).toLocaleDateString("pt-BR")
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

pesquisa.addEventListener("input", mostrarCobrancas);
// CADASTRAR COBRANÇA
form.addEventListener("submit", async function(evento) {
  evento.preventDefault();

  if (!usuarioAtual) {
    alert("Entre na sua conta primeiro.");
    return;
  }

  const cobranca = {
    user_id: usuarioAtual,
    nome: document.getElementById("nome").value.trim(),
    valor: Number(document.getElementById("valor").value),
    vencimento: document.getElementById("vencimento").value,
    telefone: document.getElementById("telefone").value.trim(),
    observacoes: document.getElementById("observacoes").value.trim()
  };

  if (!cobranca.nome || !cobranca.vencimento ||
      !Number.isFinite(cobranca.valor) || cobranca.valor <= 0) {
    alert("Confira os dados da cobrança.");
    return;
  }

  const { error } = await supabaseClient
    .from("cobrancas")
    .insert(cobranca);

  if (error) {
    alert("Erro ao cadastrar: " + error.message);
    return;
  }

  form.reset();
  await carregarCobrancas();
});

// MARCAR COMO PAGA
async function marcarPago(id) {
  const { error } = await supabaseClient
    .from("cobrancas")
    .update({
      pago: true,
      data_pagamento: new Date().toISOString()
    })
    .eq("id", id);

  if (error) {
    alert("Erro ao registrar pagamento: " + error.message);
    return;
  }

  await carregarCobrancas();
}

// EXCLUIR COBRANÇA
async function excluirCobranca(id) {
  if (!confirm("Tem certeza que deseja excluir esta cobrança?")) {
    return;
  }

  const { error } = await supabaseClient
    .from("cobrancas")
    .delete()
    .eq("id", id);

  if (error) {
    alert("Erro ao excluir: " + error.message);
    return;
  }

  await carregarCobrancas();
}

// EDITAR COBRANÇA
async function editarCobranca(id) {
  const cobranca = cobrancas.find(c => c.id === id);
  if (!cobranca) return;

  const novoNome = prompt("Nome:", cobranca.nome);
  if (novoNome === null) return;

  const novoValor = prompt("Valor:", cobranca.valor);
  if (novoValor === null) return;

  const novoVencimento = prompt(
    "Vencimento (AAAA-MM-DD):",
    cobranca.vencimento
  );
  if (novoVencimento === null) return;

  const valor = Number(novoValor);

  if (!novoNome.trim() || !Number.isFinite(valor) || valor <= 0) {
    alert("Confira o nome e o valor informado.");
    return;
  }

  const { error } = await supabaseClient
    .from("cobrancas")
    .update({
      nome: novoNome.trim(),
      valor: valor,
      vencimento: novoVencimento
    })
    .eq("id", id);

  if (error) {
    alert("Erro ao editar: " + error.message);
    return;
  }

  await carregarCobrancas();
}

// MOSTRAR OU ESCONDER AS TELAS
function mostrarAplicativo(logado) {
  document.getElementById("telaLogin").hidden = logado;
  document.getElementById("app").hidden = !logado;
}

// CRIAR CONTA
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

// ENTRAR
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

// VERIFICAR SESSÃO
async function atualizarSessao(session) {
  if (session && session.user) {
    usuarioAtual = session.user.id;
    mostrarAplicativo(true);
    await carregarCobrancas();
    adicionarBotaoNotificacoes();
  } else {
    usuarioAtual = null;
    cobrancas = [];
    mostrarAplicativo(false);
    mostrarCobrancas();
  }
}
const VAPID_PUBLIC_KEY = "BHPOQeuDPw8j62IU_5OzMC94N2CduUL2r79HZtTJYxl6CyY8VSHSt2ZAneX6mBuviaO-cd4PEtLsOpXcoX0TOf4";

function converterChaveVapid(chave) {
  const padding = "=".repeat((4 - chave.length % 4) % 4);
  const base64 = (chave + padding)
    .replace(/-/g, "+")
    .replace(/_/g, "/");

  const binario = atob(base64);
  return Uint8Array.from(binario, letra => letra.charCodeAt(0));
}

function adicionarBotaoNotificacoes() {
  const aplicativo = document.getElementById("app");

  if (!aplicativo || document.getElementById("ativarNotificacoes")) {
    return;
  }

  const botao = document.createElement("button");
  botao.id = "ativarNotificacoes";
  botao.type = "button";
  botao.textContent = "Ativar notificações";

  botao.style.padding = "12px 18px";
  botao.style.margin = "12px";
  botao.style.background = "#173b57";
  botao.style.color = "white";
  botao.style.border = "none";
  botao.style.borderRadius = "8px";
  botao.style.cursor = "pointer";

  botao.addEventListener("click", async () => {
    try {
      if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
        alert("Este navegador não oferece suporte a notificações push.");
        return;
      }

      if (!("Notification" in window)) {
        alert("As notificações não estão disponíveis neste navegador.");
        return;
      }

      const permissao = await Notification.requestPermission();

      if (permissao !== "granted") {
        alert("Permissão para notificações não concedida.");
        return;
      }

      const registro = await navigator.serviceWorker.ready;

      let assinatura = await registro.pushManager.getSubscription();

      if (!assinatura) {
        assinatura = await registro.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: converterChaveVapid(VAPID_PUBLIC_KEY)
        });
      }

      const dados = assinatura.toJSON();

      const { error } = await supabaseClient
        .from("push_subscriptions")
        .upsert({
          user_id: usuarioAtual,
          endpoint: dados.endpoint,
          p256dh: dados.keys.p256dh,
          auth: dados.keys.auth
        }, {
          onConflict: "endpoint"
        });

      if (error) throw error;

      botao.textContent = "Notificações ativadas";
      alert("Dispositivo cadastrado para receber notificações!");

    } catch (erro) {
      console.error("Erro nas notificações:", erro);
      alert("Não foi possível ativar: " + erro.message);
    }
  });

  aplicativo.appendChild(botao);
}
supabaseClient.auth.onAuthStateChange((evento, session) => {
  setTimeout(() => atualizarSessao(session), 0);
});

supabaseClient.auth.getSession().then(({ data, error }) => {
  if (error) {
    console.error("Erro ao verificar sessão:", error.message);
    return;
  }

  atualizarSessao(data.session);
});


// ATIVAR SERVICE WORKER
if ("serviceWorker" in navigator) {
  window.addEventListener("load", async () => {
    try {
      await navigator.serviceWorker.register("./service-worker.js");
      console.log("CobraFácil: Service Worker ativado!");
    } catch (erro) {
      console.error("Erro ao ativar Service Worker:", erro);
    }
  });
}
