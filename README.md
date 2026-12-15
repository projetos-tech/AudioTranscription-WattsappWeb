# VoiceNote 0.2.0

Extensão experimental para Firefox e página local de transcrição em português do Brasil. Requer Node.js 22 ou mais recente e uma [chave da Groq](https://console.groq.com/keys).

1. Feche o servidor antigo com Ctrl+C. Extraia o ZIP e abra Start.cmd. Cole a chave no terminal. Enter sem chave ativa a demonstração sem transcrição. A variável GROQ_API_KEY tem prioridade.
2. Abra http://127.0.0.1:48372/ e escolha o arquivo OGG. Clique em Transcrever. O serviço precisa ficar aberto. Não abra file.html diretamente.
3. Para usar no Firefox, abra about:debugging#/runtime/this-firefox e carregue extension/manifest.json como extensão temporária. Recarregue o WhatsApp Web. Repita a instalação após reiniciar o Firefox.
4. Se a mensagem expuser um único elemento audio com URL blob acessível, use Transcrever na conversa. Caso contrário, baixe o áudio e use a página local.

Aceita OGG, Opus, WebM, MP3, MP4, M4A, WAV e FLAC até 24 MB. A Groq recebe o áudio selecionado e pode cobrar pelo uso. O modelo whisper-large-v3-turbo recebe o idioma pt e uma orientação para escrita brasileira. O resultado pode variar.

O serviço escuta apenas na interface local e confia nos processos do computador. Não exponha a porta à internet. Nenhum histórico é gravado pelo servidor. Encerre com Ctrl+C. Nunca versione chaves.

Teste com node test.cjs com o servidor parado. Usa dados sintéticos e simula a resposta da Groq.
