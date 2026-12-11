// ===== 1. Pegando os elementos da tela =====
// querySelector procura o elemento; const = a variável não é trocada
const form = document.querySelector('#form');
const lista = document.querySelector('#lista');
const busca = document.querySelector('#busca');
const resumo = document.querySelector('#resumo');
const tituloForm = document.querySelector('#titulo-form');
const btnCancelar = document.querySelector('#btn-cancelar');

// mesmos nomes dos ids dos campos, assim dá pra usar um loop
const campos = ['nome', 'email', 'idade', 'especialidade', 'data', 'status', 'cep', 'endereco'];

// ===== 2. Carregando o que já estava salvo =====
// getItem pega o texto, JSON.parse vira array. Se não tiver nada, usa []
// é let porque a lista vai ser trocada depois
let consultas = JSON.parse(localStorage.getItem('consultas')) || [];

// array -> texto, e guarda no navegador
function salvarNoStorage() {
  localStorage.setItem('consultas', JSON.stringify(consultas));
}

// ===== 3. Criar e atualizar =====
form.addEventListener('submit', (event) => {
  event.preventDefault(); // não deixa a página recarregar

  const consulta = {}; // objeto vazio
  campos.forEach((campo) => { // pra cada nome de campo...
    // ...pega o valor digitado (trim tira espaços das pontas)
    consulta[campo] = document.querySelector('#' + campo).value.trim();
  });

  // campo vazio vira 0, que conta como falso
  const idEditando = Number(document.querySelector('#id').value);

  if (idEditando) {
    consulta.id = idEditando;
    // map cria uma lista nova, trocando só o item com esse id
    consultas = consultas.map((item) => (item.id === idEditando ? consulta : item));
  } else {
    consulta.id = Date.now(); // hora atual em milissegundos
    consultas.push(consulta); // coloca no fim da lista
  }

  salvarNoStorage();
  limparFormulario();
  mostrarConsultas();
});

// ===== 4. Ler: desenha os cards =====
function mostrarConsultas() {
  lista.innerHTML = ''; // limpa antes, senão duplica

  const texto = busca.value.toLowerCase(); // minúsculo pra comparar
  const filtradas = consultas.filter((c) => c.nome.toLowerCase().includes(texto));

  filtradas.forEach((c) => {
    const card = document.createElement('article'); // cria o card
    card.classList.add('card', c.status.toLowerCase()); // define a cor

    // textos que vão aparecer; com crase dá pra usar ${variavel}
    const linhas = [
      c.nome,
      `${c.idade} anos - ${c.email}`,
      `${c.especialidade} (${c.status})`,
      new Date(c.data).toLocaleString('pt-BR'), // data no formato brasileiro
      c.endereco || 'Sem endereço',
    ];

    linhas.forEach((linha) => {
      const p = document.createElement('p');
      p.textContent = linha; // não executa HTML digitado
      card.appendChild(p);   // coloca o parágrafo dentro do card
    });

    card.appendChild(criarBotao('Editar', 'btn-editar', () => editarConsulta(c.id)));
    card.appendChild(criarBotao('Excluir', 'btn-excluir', () => excluirConsulta(c.id)));
    lista.appendChild(card); // agora o card aparece na tela
  });

  // reduce: começa em 0 e soma 1 a cada consulta agendada
  const agendadas = consultas.reduce((soma, c) => (c.status === 'Agendada' ? soma + 1 : soma), 0);
  resumo.textContent = `Total: ${consultas.length} | Agendadas: ${agendadas}`;
}

// cria um botão, pra não repetir código
function criarBotao(texto, classe, aoClicar) {
  const botao = document.createElement('button');
  botao.textContent = texto;
  botao.classList.add(classe);
  botao.addEventListener('click', aoClicar); // o que fazer no clique
  return botao;
}

// ===== 5. Editar: joga os dados de volta no formulário =====
function editarConsulta(id) {
  const consulta = consultas.find((c) => c.id === id); // acha o item

  campos.forEach((campo) => {
    document.querySelector('#' + campo).value = consulta[campo];
  });
  document.querySelector('#id').value = id; // avisa que é edição

  tituloForm.textContent = 'Editando consulta';
  btnCancelar.classList.remove('escondido'); // mostra o botão
  tituloForm.scrollIntoView({ behavior: 'smooth' }); // rola até o form
}

// ===== 6. Excluir =====
function excluirConsulta(id) {
  if (!confirm('Quer mesmo excluir essa consulta?')) return; // cancelou, para aqui

  consultas = consultas.filter((c) => c.id !== id); // fica todo mundo menos esse
  salvarNoStorage();
  limparFormulario();
  mostrarConsultas();
}

// volta o formulário pro modo "novo cadastro"
function limparFormulario() {
  form.reset();
  document.querySelector('#id').value = ''; // reset não limpa campo hidden
  tituloForm.textContent = 'Nova consulta';
  btnCancelar.classList.add('escondido');
}

// ===== 7. Bônus: ViaCEP =====
async function buscarCep() { // async permite usar await
  const cep = document.querySelector('#cep').value.replace(/\D/g, ''); // só números
  if (cep.length !== 8) return; // CEP incompleto

  try { // tenta...
    const resposta = await fetch(`https://viacep.com.br/ws/${cep}/json/`); // pede
    const dados = await resposta.json(); // transforma a resposta em objeto

    if (dados.erro) {
      alert('CEP não encontrado');
      return;
    }

    const partes = [dados.logradouro, dados.bairro, dados.localidade, dados.uf];
    // tira os vazios e junta com vírgula
    document.querySelector('#endereco').value = partes.filter(Boolean).join(', ');
  } catch (erro) { // ...se falhar (sem internet, por ex.), cai aqui
    alert('Não deu pra buscar o CEP. Preencha o endereço na mão.');
  }
}

// ===== 8. Ligando os eventos =====
document.querySelector('#cep').addEventListener('blur', buscarCep); // ao sair do campo
busca.addEventListener('input', mostrarConsultas); // a cada letra
btnCancelar.addEventListener('click', limparFormulario);

mostrarConsultas(); // primeira exibição ao abrir a página