# VoiceNote 0.3.2 · Firefox

[Abrir VoiceNote no navegador](https://projetos-tech.github.io/AudioTranscription-WattsappWeb/)

No site, Whisper Medium é o padrão (cerca de 790 MB na primeira transcrição). O navegador pode armazenar os fragmentos do modelo em cache. O áudio é processado na memória da aba e não é enviado ao GitHub. Para dispositivos com pouca memória, selecione Base. A extensão e o pacote offline continuam usando Base.

Transcrição gratuita de mensagens de voz em português no próprio computador. O Whisper Base multilíngue roda em WebAssembly. O idioma é português, sem garantia de ortografia específica do Brasil. Revise o resultado, principalmente com ruído, nomes e números.

## Transcrever um arquivo em dois passos

1. [Baixe o pacote completo](https://github.com/projetos-tech/AudioTranscription-WattsappWeb/releases/download/v0.3.2/VoiceNote-0.3.2.zip) e extraia tudo.
2. Abra **extension/file.html** no Firefox, escolha o áudio e clique em **Transcrever localmente**. Dispensa instalação, conta, Start.cmd e internet. Mantenha a pasta vendor no lugar.

## Instalar a extensão para o WhatsApp Web

1. Extraia o ZIP completo com a pasta vendor. O botão Code → Download ZIP do GitHub entrega só os fontes. Para esses arquivos, siga a seção de compilação.
2. No Firefox 128 ou posterior abra `about:debugging#/runtime/this-firefox`. Remova a versão temporária anterior e use **Carregar extensão temporária** com o manifest.json da nova versão.
3. Recarregue o WhatsApp Web. Clique em **Transcrever · Local** na mensagem. Se necessário, reproduza a nota por um instante. A integração experimental depende de um elemento de áudio com URL blob acessível.
4. Se o botão faltar, baixe a mensagem, abra o VoiceNote no menu de extensões, selecione o arquivo e clique em **Transcrever localmente**.

A extensão temporária precisa ser carregada novamente ao reiniciar o Firefox. Não há assinatura da Mozilla nesta pré-alfa.

## Privacidade e limites

O modo local dispensa Node.js, servidor, conta e chave. Não baixa modelos, não usa telemetria, não guarda histórico e nunca alterna automaticamente para a nuvem. O texto exibido na conversa fica na página do WhatsApp. Para maior privacidade use a aba de arquivos. Limites locais de 24 MB e 10 minutos. Use formatos decodificados pelo Firefox, como OGG/Opus e WAV. A velocidade depende da CPU.

## Groq opcional

Só na aba de arquivos, selecione **Na nuvem · Groq**. No Windows com Node.js 22+, execute Start.cmd e informe sua chave da Groq no terminal. Em outros sistemas configure GROQ_API_KEY no ambiente e execute `node server.cjs`. Clique em **Verificar conexão**. O botão de envio transfere o áudio escolhido à Groq, sujeito às condições e limites da conta. A página http://127.0.0.1:48372/ também inicia no modo local ao usar o pacote completo. O servidor confia nos processos locais. Encerre com Ctrl+C. Não publique a chave.

## Compilar a partir dos fontes

Com Node.js 22+, curl e tar, execute `node build.mjs` na raiz. O script baixa dependências públicas, verifica SHA-256 e monta extension/vendor. Carregue extension/manifest.json. Para distribuir, compacte a pasta extension com vendor. Para testar a ponte da Groq com uma resposta simulada, pare o servidor e execute `node test.cjs`.

[Licença MIT](LICENSE) para o código original. Veja [componentes de terceiros](THIRD_PARTY.md). Projeto independente, sem vínculo com o WhatsApp.
