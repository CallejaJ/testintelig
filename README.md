# Testintelig

Test de razonamiento **gratuito y sin ánimo de lucro**: 40 preguntas en unos 25 minutos, puntuadas con Teoría de
Respuesta al Ítem (TRI) y expresadas como CI estimado (media 100, DE 15) con su intervalo de confianza al 90 %.

> No es un diagnóstico clínico. Ver el aviso completo en la app.

## Bloques

| Bloque | Ítems | Límite | Origen |
| --- | --- | --- | --- |
| Matrices (adaptativo) | 15 | 30 s | MaRs-IB, parámetros 3PL publicados |
| Series numéricas y de letras | 10 | 60 s | Generador propio |
| Rotación 3D | 8 | 45 s | Generador propio |
| Razonamiento verbal | 7 | 45 s | Banco propio en español (borrador) |

Cada bloque empieza con 2 ítems de práctica que no puntúan.

## Arquitectura

```
src/
  lib/                     dominio puro (sin Next.js), probado con Vitest
    rng.ts                 PRNG determinista: cada ítem se reproduce con (semilla, paso)
    irt/                   modelo 3PL, información, EAP, conversión a CI
    items/                 generadores de series y rotación 3D, banco verbal
    test/                  plan del test, motor (máquina de estados) y resultado
    attestation/           compromiso criptográfico y puerto Attestor (paso 4)
  server/                  solo servidor ("server-only")
    mars.ts                banco MaRs-IB y selección adaptativa
    seal.ts                estado de sesión cifrado con AES-256-GCM
    test-service.ts        casos de uso: empezar, siguiente ítem, responder
    response-sink.ts       puerto para guardar respuestas (fase 1 de calibración)
  app/                     páginas y rutas API (Next.js App Router)
  components/              interfaz del test y de resultados
```

- **Sin base de datos (por ahora).** El estado de la sesión viaja cifrado y autenticado en cada petición; el
  cliente nunca ve las claves de respuesta. Las imágenes de MaRs-IB tienen nombres opacos y el manifiesto que dice
  cuál es la correcta solo existe en el servidor.
- **El tiempo se controla en el servidor.** Cada ítem guarda cuándo se sirvió; una respuesta fuera de plazo
  (más 4 s de margen de red) cuenta como fallo.
- **Preparado para la certificación on-chain (paso 4).** Al terminar se calcula
  `commitment = SHA-256(JSON canónico del resultado | sal)`. La sal solo la tiene la persona; en la cadena solo irá
  el hash. `Attestor` es el puerto que implementará el adaptador de EAS (Base u Optimism), y el servidor devuelve un
  `resultToken` sellado para poder verificar después que emitió ese resultado.

Limitación conocida: al no haber base de datos, una sesión no se puede marcar como "usada". Antes de certificar
(paso 4) habrá que guardar sesiones y resultados para impedir reintentos con un token antiguo.

## Desarrollo

```bash
npm install
cp .env.example .env.local   # pon un SESSION_SECRET
npm run dev                  # http://localhost:3000
npm test                     # pruebas unitarias
```

En Vercel hay que definir `SESSION_SECRET` en las variables de entorno del proyecto.

### Regenerar el banco MaRs-IB

```bash
git clone https://github.com/ndawlab/mars-irt
git clone https://github.com/jakub-jedrusiak/mars-ib-cat
node scripts/prepare-mars.mjs mars-irt/tutorials/stats.csv mars-ib-cat/public/images
```

Regenerar cambia los nombres opacos de las imágenes (`public/m/`) y el manifiesto (`src/server/data/mars-bank.json`).

## Licencias y atribución

- **Matrices:** Matrix Reasoning Item Bank (MaRs-IB), Chierchia, Fuhrmann, Knoll, Pi-Sunyer, Sakhardande y Blakemore
  (2019), *Royal Society Open Science* 6(10):190232, <https://doi.org/10.1098/rsos.190232>. Licencia CC BY-NC: solo
  uso no comercial. Si el proyecto se monetiza, hay que sustituir este banco.
- **Parámetros TRI:** Zorowitz, Chierchia, Blakemore y Daw (2023), <https://github.com/ndawlab/mars-irt> (MIT).
  Conversión usada: `b = β / α`, porque el modelo original es `P = γ + (1 − γ)·logit⁻¹(α·θ − β)`.
- **Imágenes AVIF:** tomadas de <https://github.com/jakub-jedrusiak/mars-ib-cat>.
- Series, rotación 3D y banco verbal: propios del proyecto.
