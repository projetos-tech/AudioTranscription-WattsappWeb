# VoiceNote para Chrome 140 ou superior

Extensão gratuita sob licença MIT. Consulte THIRD_PARTY.md para os componentes incluídos.
A versão Chrome usa Manifest V3. O diretório amo é uma etapa intermediária compartilhada com o Firefox. Somente chrome-dist vai para a loja.

## Compilação

Em um diretório novo, use Node.js 24 com npm, curl e tar disponíveis no PATH.
Execute npm install --prefix chrome e node chrome/build.cjs na raiz do repositório. A primeira compilação baixa os modelos e bibliotecas e verifica checksums.json.
Para repetir a compilação, mova chrome-dist para outro diretório antes de executar novamente.
Compacte o conteúdo de chrome-dist com manifest.json na raiz. Não inclua a pasta pai.
No Chrome, abra chrome://extensions, ative o modo do desenvolvedor e carregue chrome-dist como extensão sem compactação. Atualize o WhatsApp Web.

## Teste

Execute npx --prefix chrome playwright install chromium e depois node chrome/test.cjs caminho/para/fala.wav.
Use uma amostra de fala em português de poucos segundos. O teste intercepta o endereço do WhatsApp Web em um perfil isolado e usa uma página simulada. Verifica a ausência do botão para texto, sua posição após Baixar para áudio e a produção de um resultado nos dois fluxos. Não avalia a precisão.
Antes da publicação, confira em uma conversa real um áudio recebido e outro enviado, incluindo reprodução, menu, transcrição, cópia e reabertura do painel. Se o áudio estiver indisponível, reproduza-o antes de tentar novamente ou selecione o arquivo.

