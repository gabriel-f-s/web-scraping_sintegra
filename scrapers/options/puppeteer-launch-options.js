const puppeteer = require('puppeteer');

const BOT_PROFILE_PATH = './bot_profile';

const PUPPETEER_LAUNCH_OPTIONS = {
    headless: false,
    userDataDir: BOT_PROFILE_PATH,
    slowMo: 50,
    ignoreHTTPSErrors: true,
    args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--window-size=1920,1080',
        '--unsafely-treat-insecure-origin-as-secure=http://www.sintegra.gov.br,http://consultasintegra.fazenda.mg.gov.br/',
        '--disable-geolocation',
        '--deny-permission-prompts',
        '--disable-dev-shm-usage',
        '--disable-gpu',
        '--disable-software-rasterizer',
        '--no-zygote',
        '--disable-accelerated-2d-canvas',
        '--disable-background-timer-throttling',
        '--disable-backgrounding-occluded-windows',
        '--disable-renderer-backgrounding',
        '--disable-features=TranslateUI',
        '--disable-ipc-flooding-protection',
        '--disable-features=VizDisplayCompositor',
        '--memory-pressure-off',
        '--max_old_space_size=4096',
        '--disable-blink-features=AutomationControlled',
        '--disable-automation',
        '--disable-infobars',
        '--no-first-run',
        '--disable-default-apps',
        '--disable-popup-blocking',
        '--disable-prompt-on-repost',
        '--disable-hang-monitor',
        '--disable-client-side-phishing-detection',
        '--disable-component-update',
        '--disable-domain-reliability',
        '--disable-features=site-per-process',
        '--disable-features=MediaRouter',
        '--disable-features=OptimizationHints',
        '--disable-features=ProcessPerSiteUpToMainFrameThreshold',
        '--enable-features=NetworkServiceInProcess2'
    ]
};

module.exports = { PUPPETEER_LAUNCH_OPTIONS };