import { registrarFonte } from '../../nucleo/agenda';
import { fonteFinancas } from './agenda';

// O módulo se registra ao ser importado (uma vez, em App.tsx).
registrarFonte(fonteFinancas);
