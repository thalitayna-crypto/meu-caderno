import 'fake-indexeddb/auto';
import '@testing-library/jest-dom/vitest';
import { configure } from '@testing-library/react';

// As telas leem o IndexedDB (simulado) antes de aparecer; com a suíte inteira em paralelo,
// isso pode passar de 1 s. 5 s evita falhas por lentidão sem esconder erro de verdade.
configure({ asyncUtilTimeout: 5000 });
