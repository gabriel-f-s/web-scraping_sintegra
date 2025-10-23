/**
 * Analisa uma string de documento para determinar se é um CPF ou CNPJ.
 * @param {string} documentNumber O número do documento, podendo conter formatação.
 * @returns {{type: ('CPF'|'CNPJ'), value: string}} Um objeto com o tipo e o valor limpo do documento.
 * @throws {Error} Se o documento não tiver 11 (CPF) ou 14 (CNPJ) dígitos.
 */
function getDocumentInfo(documentNumber) {
    if (!documentNumber || typeof documentNumber !== 'string') {
        throw new Error('Número do documento inválido. Deve ser uma string.');
    }

    const cleanedValue = documentNumber.replace(/\D/g, '');

    if (cleanedValue.length === 11) {
        return {
            type: 'CPF',
            value: cleanedValue
        };
    }

    if (cleanedValue.length === 14) {
        return {
            type: 'CNPJ',
            value: cleanedValue
        };
    }

    throw new Error(`Documento '${documentNumber}' é inválido. Após a limpeza, resultou em '${cleanedValue}', que não possui 11 ou 14 dígitos.`);
}

module.exports = { getDocumentInfo };