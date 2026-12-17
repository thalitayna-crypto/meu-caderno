import { registrarFonte } from '../../nucleo/agenda';
import { fonteEstagio } from './agenda';

// O módulo se registra ao ser importado (uma vez, em App.tsx).
registrarFonte(fonteEstagio);
