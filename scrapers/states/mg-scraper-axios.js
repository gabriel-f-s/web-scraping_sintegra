const axios = require("axios");
const cheerio = require("cheerio");
const querystring = require('querystring');

class SintegraMGScraper {
    static type = 'axios'; // Marcamos como axios para a factory

    /**
     * Tenta executar o fluxo de login do Gov.br usando requisições diretas.
     */
    async run(credentials) {
        const { documentType, documentValue, username, password } = credentials;

        const authUrl = 'https://sso.acesso.gov.br/login?client_id=p-dfe-portal.svrs.rs.gov.br&authorization_id=199eea2bf08'

        try {
            const session = axios.create({
                withCredentials: true,
                maxRedirects: 10,
            });

            const browserHeaders = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/108.0.0.0 Safari/537.36',
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
            'Accept-Language': 'pt-BR',
            'Accept-Encoding': 'gzip, deflate, br, zstd',
            'Referer': 'http://www.sintegra.gov.br/',
            'Sec-GPC': '1',
            'Connection': 'keep-alive',
            'Cookie': 'Session_Gov_Br_Prod=IbARfRoeVWye0RVQN4Y-xYa756JKp-vlYtAYUdyl.scp-67f79784f6-nmpnn; INGRESSCOOKIE=7b2a6e5201c11f53; TS01ecd73c=01fef04d4ef5707c881362a880a47d223837f7916ad1a4156caf35fe8f5642978caefa2c81025982ba2e71b9f7089591923542c9f44a20398272e121cca9377c0e274d305128ee5bc91ad289f56ec442886693f1ec',
            'Upgrade-Insecure-Requests': '1',
            'Sec-Fetch-Dest': 'document',
            'Sec-Fetch-Mode': 'navigate',
            'Sec-Fetch-Site': 'cross-site',
            'Sec-Fetch-User': '?1',
            'DNT': '1',
            'Priority': 'u=0, i'
            };

            console.log(`[AXIOS-MG] Etapa 1: Acessando a URL de autenticação: ${authUrl} para iniciar a sessão...`);
            const initialResponse = await session.post(authUrl, { headers: browserHeaders });
            const loginPageHtml = initialResponse.data;
            const $ = cheerio.load(loginPageHtml);

            console.log(loginPageHtml);

            const csrfToken = $('input[name="csrf_token"]').val();
            const formActionUrl = $('form').attr('action');

            if (!csrfToken || !formActionUrl) {
                throw new Error('Não foi possível encontrar os tokens de formulário necessários. O site provavelmente usa JavaScript para gerá-los.');
            }
            console.log('[AXIOS-MG] Página de login carregada. Tentando enviar CPF...');

            const cpfFormData = {
                'csrf_token': csrfToken,
                'accountId': username,
            };

            const passwordPageResponse = await session.post(
                formActionUrl,
                querystring.stringify(cpfFormData),
                {
                    headers: {
                        ...browserHeaders,
                        'Content-Type': 'application/x-www-form-urlencoded',
                        'Referer': initialResponse.request.res.responseUrl,
                    },
                }
            );

            console.log('[AXIOS-MG] Etapa 2: CPF enviado. Analisando resposta para a página de senha...');
            const passwordPageHtml = passwordPageResponse.data;
            const $$ = cheerio.load(passwordPageHtml);

            const newCsrfToken = $$('input[name="csrf_token"]').val();
            const newFormActionUrl = $$('form').attr('action');

            if (!newCsrfToken || !newFormActionUrl) {
                throw new Error('Não foi possível encontrar o formulário de senha. A transição falhou.');
            }

            console.log('[AXIOS-MG] Etapa 3: Enviando senha...');

            return { success: false, message: "A automação com Axios não foi concluída." };

        } catch (error) {
            if (error.response) {
                console.error('Server responded with status code:', error.response.status);
                console.error('Response data:', error.response.data);
                console.error('Response headers:', error.response.headers);
            } else if (error.request) {
                console.error('No response received:', error.request);
            } else {
                console.error('Error setting up request:', error.message);
            }
            console.error(`Erro na tentativa de login com Axios para MG: ${error.message}`);
            throw error;
        }
    }
}

module.exports = SintegraMGScraper;