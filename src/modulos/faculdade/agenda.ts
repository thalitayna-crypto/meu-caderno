import type { FonteDeAgenda, ItemDeAgenda } from '../../nucleo/agenda';
import { momento } from '../calendario/regras';
import { NOME_DO_TIPO } from './modelo';
import { aulasNoIntervalo } from './regras';
import { lerSemestre, repositoriosFaculdade } from './repositorios';

/** Aulas (pelos horários semanais) e avaliações das disciplinas não arquivadas. */
export const fonteFaculdade: FonteDeAgenda = {
  modulo: 'faculdade',
  async itens(inicio, fim, db) {
    const { disciplinas, avaliacoes } = repositoriosFaculdade(db);
    const ativas = new Map((await disciplinas.listar()).filter((d) => !d.arquivada).map((d) => [d.id, d]));
    const semestre = await lerSemestre(db);
    const itens: ItemDeAgenda[] = [];
    for (const d of ativas.values()) {
      for (const { dia, horario } of aulasNoIntervalo(d, inicio, fim, semestre)) {
        itens.push({
          chave: `faculdade:aula:${d.id}:${dia}:${horario.inicio}`,
          modulo: 'faculdade',
          titulo: horario.sala ? `Aula de ${d.nome} (${horario.sala})` : `Aula de ${d.nome}`,
          inicio: momento(dia, horario.inicio),
          fim: momento(dia, horario.fim),
          diaInteiro: false,
          origem: { tabela: 'disciplinas', id: d.id },
          rota: `/faculdade/${d.id}`,
        });
      }
    }
    for (const a of await avaliacoes.listar()) {
      const d = ativas.get(a.disciplinaId);
      if (!d || a.data < inicio || a.data > fim) continue;
      itens.push({
        chave: `faculdade:aval:${a.id}`,
        modulo: 'faculdade',
        titulo: a.tipo === 'questionario' ? `Prazo do ${a.titulo.toLocaleLowerCase('pt-BR')} (${d.nome})` : `${NOME_DO_TIPO[a.tipo]}: ${a.titulo} (${d.nome})`,
        inicio: a.hora ? momento(a.data, a.hora) : a.data,
        diaInteiro: !a.hora,
        origem: { tabela: 'avaliacoes', id: a.id },
        rota: `/faculdade/${d.id}`,
      });
    }
    return itens;
  },
};
