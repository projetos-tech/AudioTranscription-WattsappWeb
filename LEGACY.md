# VoiceNote · Transcrição local em português

## Chrome 140+ para computador · 0.4.2

[Baixar a prévia para Chrome](https://github.com/projetos-tech/AudioTranscription-WattsappWeb/releases/download/chrome-v0.4.2/VoiceNote-Chrome-0.4.2.zip) · [Guia ilustrado](https://projetos-tech.github.io/AudioTranscription-WattsappWeb/chrome.html) · [Compilação e testes](chrome/README.md) · [Privacidade](chrome/PRIVACY.md)

Extraia o ZIP em uma pasta permanente. Em `chrome://extensions`, ative o modo do desenvolvedor e escolha **Carregar sem compactação**. Selecione a pasta com `manifest.json` e recarregue o WhatsApp Web. A edição Chrome traz o Whisper Base e recebe atualizações manuais.

## Firefox 0.4.1 e site

[Abrir VoiceNote no navegador](https://projetos-tech.github.io/AudioTranscription-WattsappWeb/)

No site, Whisper Small é o padrão (cerca de 265 MB na primeira transcrição). O navegador pode armazenar os fragmentos do modelo em cache. O áudio é processado na memória da aba e não é enviado ao GitHub. Para dispositivos com pouca memória, selecione Base. O menu da extensão começa com Base e permite refazer com Small. Ambos vêm no ZIP. A página de arquivos usa Base.

Transcrição gratuita de mensagens de voz em português no próprio computador. O Whisper Base multilíngue roda em WebAssembly. O idioma é português, sem garantia de ortografia específica do Brasil. Revise o resultado, principalmente com ruído, nomes e números.

## Transcrever um arquivo em dois passos

1. [Baixe o pacote completo](https://github.com/projetos-tech/AudioTranscription-WattsappWeb/releases/download/v0.4.1/VoiceNote-0.4.1.zip) e extraia tudo.
2. Abra **extension/file.html** no Firefox, escolha o áudio e clique em **Transcrever localmente**. Dispensa instalação, conta, Start.cmd e internet. Mantenha a pasta vendor no lugar.

## Instalar a extensão para o WhatsApp Web

1. Extraia o ZIP completo com a pasta vendor. O botão Code → Download ZIP do GitHub entrega só os fontes. Para esses arquivos, siga a seção de compilação.
2. No Firefox 128 ou posterior abra `about:debugging#/runtime/this-firefox`. Remova a versão temporária anterior e use **Carregar extensão temporária** com o manifest.json da nova versão.
3. Recarregue o WhatsApp Web. Abra o menu da mensagem de voz e escolha **Transcrever áudio** logo abaixo de **Baixar**.
4. No pop-up, reproduza, copie ou escolha Small e clique em **Refazer**. Feche pelo ×, Esc ou clicando fora. Uma transcrição em andamento pode terminar em segundo plano.
5. O acesso direto depende do player da mensagem. Se o WhatsApp ainda não disponibilizou o áudio, reproduza-o por um instante e tente de novo. Se necessário, use **Baixar**, reabra o pop-up e clique em **Escolher áudio**. Se a opção não aparecer, use a aba de arquivos da extensão.

A partir da 0.4.1, recarregue a aba antes de dar play. Para players compartilhados ou fora do DOM, a extensão observa o início da reprodução e o botão de pausa na mensagem. Mantém uma referência à URL local por até cinco minutos de uso, vinculada ao elemento e ao identificador da mensagem. Só lê os bytes ao solicitar a transcrição. Se o WhatsApp revogar a URL ou usar streaming sem um arquivo acessível, use a seleção manual.

O reconhecimento do menu depende da estrutura do WhatsApp Web. Sem um áudio identificável na mensagem ou sem a opção de download, o botão não é oferecido. O VoiceNote não lê o último áudio global da página para evitar trocar mensagens.

A extensão temporária precisa ser carregada novamente ao reiniciar o Firefox. Não há assinatura da Mozilla nesta pré-alfa.

## Privacidade e limites

O modo local dispensa Node.js, servidor, conta e chave. Não baixa modelos, não usa telemetria, não guarda histórico e nunca alterna automaticamente para a nuvem. O texto exibido na conversa fica na página do WhatsApp. Para maior privacidade use a aba de arquivos. Limites locais de 24 MB e 10 minutos. Use formatos decodificados pelo Firefox, como OGG/Opus e WAV. A velocidade depende da CPU.

## Groq opcional

Só na aba de arquivos, selecione **Na nuvem · Groq**. No Windows com Node.js 22+, execute Start.cmd e informe sua chave da Groq no terminal. Em outros sistemas configure GROQ_API_KEY no ambiente e execute `node server.cjs`. Clique em **Verificar conexão**. O botão de envio transfere o áudio escolhido à Groq, sujeito às condições e limites da conta. A página http://127.0.0.1:48372/ também inicia no modo local ao usar o pacote completo. O servidor confia nos processos locais. Encerre com Ctrl+C. Não publique a chave.

## Compilar a partir dos fontes

Com Node.js 22+, curl e tar, execute `node build.mjs` e `node web/small.mjs --addon` na raiz. O script baixa dependências públicas, verifica SHA-256 e monta extension/vendor. Carregue extension/manifest.json. Para distribuir, compacte a pasta extension com vendor. Para testar a ponte da Groq com uma resposta simulada, pare o servidor e execute `node test.cjs`.

[Licença MIT](LICENSE) para o código original. Veja [componentes de terceiros](THIRD_PARTY.md). Projeto independente, sem vínculo com o WhatsApp.

