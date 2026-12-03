# Video Digital — Site educacional

Site interativo sobre video digital para a disciplina de Sistemas Multimedia.

## Como abrir

Use um servidor local para abrir o site. Abrir `index.html` diretamente pode impedir o navegador de carregar ou reproduzir as midias.

```bash
python -m http.server 8080
```

Execute o comando na pasta do projeto (onde esta `index.html`) e acesse `http://localhost:8080`.

## O que tem no site

- 10 modulos: introducao, funcionamento, FPS, resolucao, compressao, codecs, midias, demonstracao, conclusao e avaliacao
- avaliacao interativa que sorteia cinco questoes de um banco de quinze, com percentual de acertos
- cronometro de 15 minutos para o modo de apresentacao
- identificacao completa dos integrantes da equipe
- Animacao de quadros
- Laboratorio de FPS (o movimento muda de verdade)
- Comparacao visual de resolucao
- Comparacao de tamanho com e sem compressao
- Player com play, pause, timeline, volume e tela cheia

## Laboratorio de midias

- **A/B** - imagem matricial x vetorial, com zoom comparado
- **C - Audio digitalizado** - forma de onda clicavel, play, volume, ficha tecnica (WAV 44,1 kHz / 16 bits / mono) e download
- **D - Musica (MIDI)** - faixa original "Tema Veloz" em estilo chiptune (melodia, baixo, arpejo e bateria), com piano roll, andamento, instrumento, volume, loop e download em MID e WAV
- **E - Video** - player embutido com resolucao/duracao detectadas e download do MP4
- **F - Animacao** - mascote-camera em sprite sheet de 8 quadros, visualizacao em canvas ou GIF, controle de FPS/velocidade, passo a passo e exportacao em WebM, PNG, GIF e sprite sheet
