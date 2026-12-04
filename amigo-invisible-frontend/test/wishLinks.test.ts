import { test } from 'node:test';
import { deepStrictEqual } from 'node:assert';
import { wishParts } from '../src/wishLinks.ts';

test('detecta enlaces entre texto y conserva los espacios y la puntuación', () => {
  deepStrictEqual(wishParts('Mirá (https://ejemplo.com/regalo), o www.tienda.com.\nGracias'), [
    { text: 'Mirá' }, { text: ' ' }, { text: '(' }, { text: 'https://ejemplo.com/regalo', href: 'https://ejemplo.com/regalo' },
    { text: '),' }, { text: ' ' }, { text: 'o' }, { text: ' ' }, { text: 'www.tienda.com', href: 'https://www.tienda.com/' },
    { text: '.' }, { text: '\n' }, { text: 'Gracias' },
  ]);
});

test('reconoce direcciones sin www, incluyendo localhost y puertos', () => {
  for (const [text, href] of [
    ['http://localhost:5173/', 'http://localhost:5173/'],
    ['https://ejemplo.com/regalo', 'https://ejemplo.com/regalo'],
    ['ejemplo.com/regalo', 'https://ejemplo.com/regalo'],
    ['http://192.168.1.10:5173/', 'http://192.168.1.10:5173/'],
  ]) deepStrictEqual(wishParts(text), [{ text, href }]);
});

test('evita convertir esquemas peligrosos, correos y direcciones inválidas', () => {
  for (const text of ['javascript:alert(1)', 'https://', 'persona@ejemplo.com', 'ftp://ejemplo.com', 'https://usuario:clave@ejemplo.com']) {
    deepStrictEqual(wishParts(text), [{ text }]);
  }
});
