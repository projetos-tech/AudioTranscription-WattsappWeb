# VoiceNote · Transcrição local em português

## Prévia 0.5.3 para computador

[Firefox 140+ · ZIP temporário](https://github.com/projetos-tech/AudioTranscription-WattsappWeb/releases/download/v0.5.3/VoiceNote-Firefox-0.5.3.zip) · [Chrome 140+ · ZIP](https://github.com/projetos-tech/AudioTranscription-WattsappWeb/releases/download/v0.5.3/VoiceNote-Chrome-0.5.3.zip) · [Arquivos e SHA-256](https://github.com/projetos-tech/AudioTranscription-WattsappWeb/releases/tag/v0.5.3)

> **Reprodução e confirmação de escuta.** Ao dar Play em uma mensagem de voz, você também inicia a transcrição local. A opção **Transcrever áudio** abaixo de **Baixar** pode iniciar a reprodução para acessar o arquivo e tentar pausá-la logo depois. Um trecho pode ser audível e o WhatsApp pode marcar a mensagem como ouvida, mesmo que você só queira ler o texto. Use o recurso se aceitar esse comportamento.

1. No Firefox, abra 'about:debugging#/runtime/this-firefox', escolha **Carregar extensão temporária** e selecione o ZIP do Firefox. A prévia sai ao reiniciar o navegador. Não renomeie o ZIP para XPI.
2. Como alternativa, no Chrome extraia o ZIP do Chrome em uma pasta permanente. Em 'chrome://extensions', ative o modo do desenvolvedor e selecione **Carregar sem compactação** na pasta com manifest.json. [Guia ilustrado](https://projetos-tech.github.io/AudioTranscription-WattsappWeb/chrome.html).
3. Recarregue o WhatsApp Web. Dê Play e continue ouvindo ou pause. O painel ocupa a parte inferior do próprio balão de áudio com dois ícones ao lado de VoiceNote. As folhas sobrepostas copiam o texto e a seta recolhe ou expande a transcrição. O clique fora mantém o painel aberto. Para desativar a transcrição ao dar Play, abra o ícone do VoiceNote e desmarque **Transcrever ao dar Play**. O menu continua disponível.
4. Se a captura falhar, reproduza a nota manualmente ou baixe a gravação e use **Arquivo**. Também é possível transcrever um arquivo pelo ícone da extensão.

Os trabalhos são enfileirados por aba. Depois que o áudio é obtido, a transcrição pode terminar mesmo ao trocar de conversa. O resultado é reaproveitado pelo identificador da mensagem enquanto a aba está aberta. Recarregar ou fechar a aba limpa o histórico em memória. Apenas a preferência de transcrição automática é salva. Evite compartilhar a tela enquanto o texto estiver visível.

Whisper Small incluído (ZIP de aproximadamente 166 MB). O Small usa mais memória e pode demorar mais do que o Base da [versão 0.5.0](https://github.com/projetos-tech/AudioTranscription-WattsappWeb/releases/tag/v0.5.0). Limite de 24 MB e 10 minutos. Revise nomes e números. A estrutura do WhatsApp Web pode variar. A extensão ignora vídeos, citações isoladas e mensagens de visualização única identificadas. Sem envio de áudios para servidores pelo VoiceNote, sem cadastro e sem chave.

[Compilar Firefox](amo/README.md) · [Compilar Chrome](chrome/README.md) · [Privacidade Firefox](amo/PRIVACY.md) · [Privacidade Chrome](chrome/PRIVACY.md)

## Site e versões anteriores

[Abrir VoiceNote no navegador](https://projetos-tech.github.io/AudioTranscription-WattsappWeb/) para transcrever um arquivo sem instalar a extensão. O site usa Whisper Small por padrão e também oferece Base.

[Prévia Firefox 0.4.1](https://github.com/projetos-tech/AudioTranscription-WattsappWeb/releases/tag/v0.4.1) · [Prévia Chrome 0.4.2](https://github.com/projetos-tech/AudioTranscription-WattsappWeb/releases/tag/chrome-v0.4.2)

Projeto gratuito e de código aberto sob licença MIT. Veja LICENSE e THIRD_PARTY.md. Sem afiliação com WhatsApp ou Meta.

[Documentação das versões anteriores e do servidor opcional](LEGACY.md)
