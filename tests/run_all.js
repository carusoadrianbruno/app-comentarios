console.log('=== Ejecutando suite completa de pruebas ===');

await import('./test_respuestas.js');
await import('./test_reglas.js');
await import('./test_api.js');

console.log('=== Suite completa finalizada con éxito (EXIT 0) ===');
