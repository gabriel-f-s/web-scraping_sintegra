const axios = require("axios");
const iconv = require("iconv-lite");
const cheerio = require("cheerio");
const querystring = require('querystring');

class SintegraGOScraper {
    static type = 'axios';

    constructor() {
        this.FORM_PAGE = "default.html";
        this.CONSULTING_PAGE = "consultar.asp";
    }

    /**
     * Executa o scraping de um documento em Goiás usando requisições diretas.
     * @param {string} baseUrl A URL base para a consulta de GO.
     * @param {object} credentials Contém documentType e documentValue.
     * @returns {Promise<Array<object>>} Uma lista de resultados da consulta.
     */
    async run(baseUrl, credentials) {
        const { documentType, documentValue } = credentials;

        try {
            console.log(baseUrl);

            const getUrl = new URL(this.FORM_PAGE, baseUrl).href;
            const postUrl = new URL(this.CONSULTING_PAGE, baseUrl).href;

            console.log(getUrl);
            console.log(postUrl);

            const getResponse = await axios.get(getUrl, {
                headers: {
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                }
            });
            const cookies = getResponse.headers['set-cookie'];
            if (!cookies) throw new Error('O servidor de GO não enviou um cookie de sessão.');

            console.log('[GO-SCRAPER] Cookie de sessão recebido:', cookies.join('; '));

            console.log(documentType, documentValue)

            const initialFormData = this._buildInitialFormData(documentType, documentValue);

            console.log('\n--- DADOS DA REQUISIÇÃO CORRIGIDA ---');
            console.log('URL do Formulário:', getUrl);
            console.log('URL de Destino:', postUrl);
            console.log('Dados do Formulário:', initialFormData);
            console.log('Headers:', this._getHeaders(getUrl, cookies));
            console.log('--------------------------------------\n');

            const postResponse = await axios.post(
                postUrl,
                querystring.stringify(initialFormData),
                { headers: this._getHeaders(getUrl, cookies) }
            );

            console.log('[GO-SCRAPER] Status Code:', postResponse.status, postResponse.statusText);

            const cceList = this._extractCceList(postResponse.data);
            if (cceList.length === 0) {
                console.log('[GO-SCRAPER] Nenhum registro encontrado para o documento informado.');
                return [];
            }
            console.log(`[GO-SCRAPER] Encontradas ${cceList.length} Inscrições Estaduais. Buscando detalhes...`);

            const results = [];
            for (const cce of cceList) {
                const detailsFormData = { rTipoDoc: '1', tDoc: cce };
                const detailsResponse = await axios.post(
                    postUrl,
                    querystring.stringify(detailsFormData),
                    {
                        headers: this._getHeaders(baseUrl, cookies, postUrl),
                        responseType: 'arraybuffer'
                    }
                );
                const decodedDetails = iconv.decode(Buffer.from(detailsResponse.data), 'windows-1252');
                results.push(this._extractDataFromPage(decodedDetails));
            }

            return results;

        } catch (error) {
            console.error(`Erro durante a execução do scraper de GO: ${error.message}`);
            throw error;
        }
    }

    /**
     * Extrai a lista de Inscrições Estaduais (CCEs) da página de resultados.
     * @private
     */
    _extractCceList(html) {
        const $ = cheerio.load(html);
        const cceList = [];
        $('a').each((i, element) => {
            const onClickAttribute = $(element).attr('onclick');
            if (onClickAttribute) {
                const match = onClickAttribute.match(/fSend\('(\d+)'\)/);
                if (match && match[1]) cceList.push(match[1]);
            }
        });
        return cceList;
    }

    /**
     * Constrói o formulário para a consulta inicial.
     * @private
     */
    _buildInitialFormData(type, value) {
        const formData = {
            rTipoDoc: (type === 'CPF' ? '3' : '2'), // 3 para CPF, 2 para CNPJ
            tDoc: value,
            tCCE: '',
            tCNPJ: (type === 'CNPJ' ? value : ''),
            tCPF: (type === 'CPF' ? value : ''),
            btCGC: 'Consultar'
        };
        return formData;
    }

    /**
     * Constrói os cabeçalhos HTTP necessários para as requisições.
     * @private
     */
    _getHeaders(refererUrl, cookies) {
        return {
            'Content-Type': 'application/x-www-form-urlencoded',
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
            'Accept-Language': 'pt-BR,pt;q=0.9,en;q=0.8',
            'Connection': 'keep-alive',
            'Cookie': cookies.join('; '),
            'Referer': refererUrl
        };
    }

    /**
     * Extrai os dados detalhados da página final de um contribuinte.
     * @private
     */
    _extractDataFromPage(html) {
        const $ = cheerio.load(html);
        const extrairPorRotulo = (rotulo) => $(`span.label_title:contains("${rotulo}")`).next('.label_text').text().trim();
        const dados = {
            cpf: extrairPorRotulo('CPF'),
            cnpj: extrairPorRotulo('CNPJ'),
            inscricaoEstadual: extrairPorRotulo('Inscrição Estadual'),
            razaoSocial: extrairPorRotulo('Razão Social'),
        };
        return dados;
    }
}

module.exports = SintegraGOScraper;