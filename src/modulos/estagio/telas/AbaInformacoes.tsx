import { type FormEvent, useId, useState } from 'react';
import { useApp } from '../../../estado';
import { hojeISO } from '../../../nucleo/datas';
import { Botao } from '../../../visual/componentes/Botao';
import { ESTAGIOS } from '../modelo';
import { fimPrevisto, formatarHoras, prazoDoRelatorio, diaNaFrase } from '../regras';
import { salvarConfig } from '../repositorios';
import { useAcoesEstagio } from './contexto';
import { FormConfig } from './FormConfig';
import type { DadosDoEstagio } from './usoEstagio';

const CAMPOS = [
  { chave: 'unidade', rotulo: 'Unidade Concedente (escola ou instituição)', tipo: 'text' },
  { chave: 'enderecoUnidade', rotulo: 'Endereço da unidade', tipo: 'text' },
  { chave: 'supervisor', rotulo: 'Supervisor(a) na unidade', tipo: 'text' },
  { chave: 'orientadora', rotulo: 'Orientadora', tipo: 'text' },
  { chave: 'emailOrientadora', rotulo: 'E-mail da orientadora', tipo: 'email' },
  { chave: 'seguradora', rotulo: 'Seguradora', tipo: 'text' },
  { chave: 'apolice', rotulo: 'Número da apólice', tipo: 'text' },
  { chave: 'representanteIes', rotulo: 'Representante da IES', tipo: 'text' },
] as const;
type Chave = (typeof CAMPOS)[number]['chave'];

/** Dados fixos do estágio sempre à mão, as regras rápidas e a configuração. */
export function AbaInformacoes({ dados }: { dados: DadosDoEstagio }) {
  const cfg = dados.cfg!;
  const { db } = useApp();
  const { reagir } = useAcoesEstagio();
  const b = useId();
  const [valores, setValores] = useState<Record<Chave, string>>(() => Object.fromEntries(CAMPOS.map((c) => [c.chave, cfg[c.chave] ?? ''])) as Record<Chave, string>);
  const [observacoes, setObservacoes] = useState(cfg.observacoes ?? '');
  const [salvo, setSalvo] = useState(false);
  const fim = fimPrevisto(cfg, dados.dias, hojeISO());
  const prazo = prazoDoRelatorio(cfg, fim);

  const salvar = async (e: FormEvent) => {
    e.preventDefault();
    const { tipo: _t, disciplinaId: _d, id: _i, criadoEm: _c, atualizadoEm: _a, aparelho: _p, ...resto } = cfg as typeof cfg & Record<string, unknown>;
    const extra = Object.fromEntries(CAMPOS.map((c) => [c.chave, valores[c.chave].trim() || undefined]));
    await salvarConfig(db, { ...(resto as Parameters<typeof salvarConfig>[1]), ...extra, observacoes: observacoes.trim() || undefined });
    setSalvo(true);
    setTimeout(() => setSalvo(false), 2000);
  };

  return (
    <div className="etg-info">
      <section className="etg-cartao" aria-labelledby="etg-fixas">
        <h2 id="etg-fixas" className="titulo titulo-secao">Informações fixas</h2>
        <form className="folha-form" onSubmit={(e) => void salvar(e)} noValidate>
          <div className="etg-info-grade">
            {CAMPOS.map((c) => (
              <div key={c.chave} className="campo">
                <label htmlFor={`${b}-${c.chave}`}>{c.rotulo}</label>
                <input id={`${b}-${c.chave}`} type={c.tipo} maxLength={200} autoComplete="off" value={valores[c.chave]} onChange={(e) => setValores((v) => ({ ...v, [c.chave]: e.target.value }))} />
              </div>
            ))}
          </div>
          {cfg.emailOrientadora && <a className="etg-link" href={`mailto:${cfg.emailOrientadora}`}>Escrever para a orientadora ✉</a>}
          <div className="campo">
            <label htmlFor={`${b}-obs`}>Outras informações (opcional)</label>
            <textarea id={`${b}-obs`} rows={3} maxLength={3000} value={observacoes} onChange={(e) => setObservacoes(e.target.value)} />
          </div>
          <div className="folha-acoes">
            {salvo && <span className="etg-salvo" role="status">Salvo ✓</span>}
            <Botao type="submit">Salvar informações</Botao>
          </div>
        </form>
      </section>

      <section className="etg-cartao etg-regras" aria-labelledby="etg-regras">
        <h2 id="etg-regras" className="titulo titulo-secao">Regras rápidas</h2>
        <ul>
          <li><strong>Carga horária total:</strong> {formatarHoras(cfg.cargaTotal)}, com {formatarHoras(cfg.horasPorDia)} por dia de estágio.</li>
          <li><strong>Término:</strong> o dia em que as horas registradas fecham as {formatarHoras(cfg.cargaTotal)}. Antes disso, eu calculo uma previsão pelos próximos dias de estágio{fim ? `: ${diaNaFrase(fim)}` : ''}.</li>
          <li><strong>Relatório:</strong> entrega em até {cfg.prazoRelatorioDias} dias corridos depois do fim (conta sábados, domingos e feriados){prazo ? `: até ${diaNaFrase(prazo)}` : ''}.</li>
          <li><strong>Dia sem entrada e saída anotadas</strong> conta a carga prevista ({formatarHoras(cfg.horasPorDia)}).</li>
        </ul>
      </section>

      <section className="etg-cartao" aria-labelledby="etg-conf">
        <h2 id="etg-conf" className="titulo titulo-secao">Configuração do estágio</h2>
        <p className="nota">Trocar de estágio guarda tudo o que é do {ESTAGIOS[cfg.estagio].nome} e começa a documentação do outro. Na Faculdade, a disciplina antiga vai para “Concluídas”.</p>
        <FormConfig cfg={cfg} textoBotao="Salvar configuração"
          onSalvo={(c) => reagir(c.estagio !== cfg.estagio ? { texto: `Agora é o ${ESTAGIOS[c.estagio].titulo}. Documentação nova pronta para começar!`, humor: 'surpreso' } : { texto: 'Configuração salva. Já atualizei a agenda e a Faculdade.', humor: 'feliz' })} />
      </section>
    </div>
  );
}
