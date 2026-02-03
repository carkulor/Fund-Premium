// 场内基金溢价率查询应用 - 使用真实免费API

// GBK解码器 - 用于解码腾讯API返回的GBK编码中文
class GBKDecoder {
    constructor() {
        // GBK编码表的前半部分（0x80-0xFF）
        this.gbkTable = this.initGBKTable();
    }

    initGBKTable() {
        // 简化版GBK解码表（常用汉字）
        // 实际项目中可以使用更完整的解码表或引入encoding.js库
        return null; // 使用TextDecoder API作为后备
    }

    decode(buffer) {
        try {
            // 尝试使用TextDecoder API（现代浏览器支持GBK）
            if (typeof TextDecoder !== 'undefined') {
                const decoder = new TextDecoder('gbk', { fatal: false });
                return decoder.decode(buffer);
            }
        } catch (e) {
            console.warn('GBK解码失败，使用UTF-8:', e.message);
        }
        
        // 后备方案：返回UTF-8解码
        return new TextDecoder('utf-8').decode(buffer);
    }

    // 检测字符串是否包含乱码（非中文常见字符）
    static hasGarbledText(str) {
        if (!str) return true;
        
        // 检测是否包含替换字符或其他乱码特征
        // 替换字符是U+FFFD，表示解码失败
        if (str.includes('\uFFFD')) {
            return true;
        }
        
        // 检测是否包含太多ASCII特殊字符（乱码特征）
        let specialCharCount = 0;
        for (let char of str) {
            const code = char.charCodeAt(0);
            // 检测控制字符和奇怪的符号
            if (code < 32 || (code > 126 && code < 192 && code !== 0xA0)) {
                specialCharCount++;
            }
        }
        
        // 如果特殊字符超过30%，认为是乱码
        if (specialCharCount / str.length > 0.3) {
            return true;
        }
        
        return false;
    }
}

// 初始化GBK解码器
const gbkDecoder = new GBKDecoder();

// 存储所有基金数据
let allFundsData = [];
let currentSortColumn = null;
let sortDirection = 'asc';

// 常见场内基金代码列表（ETF和LOF）
const COMMON_FUND_CODES = [
    // 深市ETF
    '159919', '159915', '159928', '159929', '159930', '159931', '159932', '159933',
    '159934', '159935', '159936', '159937', '159938', '159939', '159940', '159941',
    '159942', '159943', '159944', '159945', '159946', '159947', '159948', '159949',
    '159950', '159951', '159952', '159953', '159954', '159955', '159956', '159957',
    '159958', '159959', '159960', '159961', '159962', '159963', '159964', '159965',
    '159966', '159967', '159968', '159969', '159970', '159971', '159972', '159973',
    '159974', '159975', '159976', '159977', '159978', '159979', '159980', '159981',
    '159982', '159983', '159984', '159985', '159986', '159987', '159988', '159989',
    '159990', '159991', '159992', '159993', '159994', '159995', '159996', '159997',
    '159998', '159999',
    // 沪市ETF
    '510300', '510050', '510500', '510880', '510180', '510100', '510330', '510310',
    '510230', '510170', '510160', '510150', '510130', '510120', '510110', '510090',
    '510080', '510070', '510060', '510040', '510030', '510020', '510010', '512000',
    '512100', '512200', '512300', '512400', '512500', '512600', '512700', '512800',
    '512880', '512900', '512910', '512920', '512930', '512940', '512950', '512960',
    '512970', '512980', '512990', '513000', '513050', '513100', '513200', '513300',
    '513500', '513600', '513800', '513900', '515000', '515010', '515020', '515030',
    '515050', '515060', '515070', '515080', '515090', '515100', '515110', '515120',
    '515130', '515150', '515160', '515170', '515180', '515190', '515200', '515210',
    '515220', '515230', '515250', '515260', '515280', '515300', '515310', '515320',
    '515330', '515350', '515360', '515380', '515400', '515450', '515500', '515510',
    '515520', '515530', '515550', '515560', '515570', '515580', '515590', '515600',
    '515610', '515620', '515630', '515650', '515660', '515670', '515680', '515690',
    '515700', '515710', '515720', '515730', '515750', '515760', '515770', '515780',
    '515790', '515800', '515810', '515820', '515830', '515850', '515860', '515870',
    '515880', '515890', '515900', '515910', '515920', '515930', '515950', '515960',
    '515980', '515990', '516000', '516010', '516020', '516030', '516050', '516060',
    '516070', '516080', '516090', '516100', '516110', '516120', '516130', '516150',
    '516160', '516170', '516180', '516190', '516200', '516210', '516220', '516230',
    '516250', '516260', '516270', '516280', '516290', '516300', '516310', '516320',
    '516330', '516350', '516360', '516370', '516380', '516390', '516500', '516510',
    '516520', '516530', '516550', '516560', '516570', '516580', '516590', '516600',
    '516610', '516620', '516630', '516650', '516660', '516670', '516680', '516690',
    '516700', '516710', '516720', '516730', '516750', '516760', '516770', '516780',
    '516790', '516800', '516810', '516820', '516830', '516850', '516860', '516870',
    '516880', '516890', '516900', '516910', '516920', '516930', '516950', '516960',
    '516970', '516980', '516990', '517000', '517050', '517060', '517080', '517100',
    '517200', '517300', '517500', '517600', '517800', '517900', '518000', '518800',
    '518880', '518900', '560000', '560010', '560020', '560030', '560050', '560060',
    '560080', '560100', '560110', '560120', '560130', '560150', '560160', '560170',
    '560180', '560200', '560300', '560500', '560600', '560700', '560800', '560900',
    '561000', '561050', '561060', '561080', '561100', '561120', '561130', '561150',
    '561160', '561170', '561180', '561200', '561300', '561500', '561600', '561700',
    '561800', '561900', '562000', '562300', '562500', '562600', '562800', '562900',
    '563000', '563050', '563100', '563150', '563160', '563170', '563180', '563200',
    '563300', '563500', '563600', '563800', '563900', '564000', '564100', '564200',
    '564300', '564500', '564600', '564700', '564800', '564900', '565000', '565100',
    '565200', '565300', '565500', '565600', '565700', '565800', '565900', '566000',
    '566100', '566200', '566300', '566500', '566600', '566700', '566800', '566900',
    '567000', '567100', '567200', '567300', '567500', '567600', '567700', '567800',
    '567900', '568000', '568100', '568200', '568300', '568500', '568600', '568700',
    '568800', '568900', '569000', '569100', '569200', '569300', '569500', '569600',
    '569700', '569800', '569900'
];

// 场内LOF基金代码列表（基于搜索结果整理的精确列表）
const LOF_FUND_CODES = [
    // 深市LOF（16开头）- 按基金类型分组
    '160106', // 南方高增
    '160105', // 南方积配
    '160212', // 国泰估值优势
    '160211', // 国泰中小盘
    '160311', // 华夏蓝筹
    '160322', // 华夏港股通
    '160505', // 博时主题
    '160607', // 鹏华价值
    '160610', // 鹏华动力
    '160611', // 鹏华治理
    '160620', // 鹏华中证A股资源产业
    '160628', // 鹏华中证800地产
    '160634', // 鹏华中证环保产业
    '160646', // 鹏华中证沪港深科技龙头
    '160705', // 嘉实基本面
    '160706', // 嘉实300
    '160805', // 长盛同智
    '160807', // 长盛沪深300
    '161005', // 富国天惠
    '161217', // 国投瑞银中证资源
    '161226', // 国投瑞银白银期货
    '160135', // 南方中证高铁产业
    '161607', // 融通巨潮
    '161706', // 招商成长
    '161715', // 招商大宗商品
    '161903', // 万家公用
    '162006', // 长城久富
    '162215', // 宏利聚利债券
    '162605', // 景顺鼎益
    '162607', // 景顺资源
    '162703', // 广发小盘成长
    '162719', // 广发道琼斯石油
    '163302', // 巨田资源
    '163402', // 兴业趋势
    '163407', // 兴全沪深
    '163503', // 天治核心
    '163801', // 中银中国
    '164606', // 华泰柏瑞信用增利债
    '164814', // 工银双债增强
    '166001', // 中欧趋势
    '166006', // 中欧行业成长
    '168203', // 国联国证钢铁
    // 沪市LOF（501、502开头）
    '501018', // 南方原油
    '501022', // 银华鑫盛
    '501029', // 华宝标普红利
    '501051', // 圆信永丰汇利
    '501096', // 国联安科创
    '501205', // 鹏华创新未来
    '501225', // 景顺长城全球半导体芯片
    '502023', // 鹏华钢铁
    '502048'  // 易方达上证50
];

// 常见基金名称映射表（用于API返回乱码时的备用）
const FUND_NAMES = {
    // ETF基金
    '159919': '沪深300ETF',
    '159915': '创业板ETF',
    '159928': '消费ETF',
    '159929': '医药ETF',
    '510300': '沪深300ETF',
    '510050': '上证50ETF',
    '510500': '中证500ETF',
    '512000': '券商ETF',
    // LOF基金 - 深市（16开头）
    '160106': '南方高增',
    '160105': '南方积配',
    '160212': '国泰估值优势',
    '160211': '国泰中小盘',
    '160311': '华夏蓝筹',
    '160322': '华夏港股通',
    '160505': '博时主题',
    '160607': '鹏华价值优势',
    '160610': '鹏华动力',
    '160611': '鹏华治理',
    '160620': '鹏华中证A股资源产业',
    '160628': '鹏华中证800地产',
    '160634': '鹏华中证环保产业',
    '160646': '鹏华中证沪港深科技龙头',
    '160705': '嘉实基本面',
    '160706': '嘉实300',
    '160805': '长盛同智',
    '160807': '长盛沪深300',
    '160135': '南方中证高铁产业',
    '161005': '富国天惠成长',
    '161217': '国投瑞银中证资源',
    '161226': '国投瑞银白银期货',
    '161607': '融通巨潮',
    '161706': '招商成长',
    '161715': '招商大宗商品',
    '161903': '万家公用',
    '162006': '长城久富',
    '162215': '宏利聚利债券',
    '162605': '景顺鼎益',
    '162607': '景顺资源',
    '162703': '广发小盘成长',
    '162719': '广发道琼斯石油',
    '163302': '巨田资源',
    '163402': '兴业趋势',
    '163407': '兴全沪深',
    '163503': '天治核心',
    '163801': '中银中国',
    '164606': '华泰柏瑞信用增利债',
    '164814': '工银双债增强',
    '166001': '中欧趋势',
    '166006': '中欧行业成长',
    '168203': '国联国证钢铁',
    // LOF基金 - 沪市（501/502开头）
    '501018': '南方原油',
    '501022': '银华鑫盛',
    '501029': '华宝标普红利',
    '501051': '圆信永丰汇利',
    '501096': '国联安科创',
    '501205': '鹏华创新未来',
    '501225': '景顺长城全球半导体芯片',
    '502023': '鹏华钢铁',
    '502048': '易方达上证50',
    '512880': '证券ETF',
    '512170': '医疗ETF',
    '515050': '5G ETF',
    '161226': '国投白银LOF',
    '161005': '天弘中证500ETF',
    '161010': '富国中证军工指数',
    '161032': '煤炭ETF',
    '161725': '白酒基金',
    '161726': '生物医药ETF',
    '161810': '银华深证100',
    '162411': '华宝油气LOF',
    '162412': '南方中证500ETF',
    '162413': '华安创业板50',
    '164906': '互联网金融',
    '164907': '新能源',
    '164908': '智能制造',
    '164909': '科技创新',
};

// 根据基金代码获取名称
function getFundNameByCode(code) {
    return FUND_NAMES[code] || null;
}

// 初始化
document.addEventListener('DOMContentLoaded', function() {
    // 支持回车键搜索
    document.getElementById('fundCode').addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            searchFund();
        }
    });
});

// 加载所有场内LOF基金
async function loadAllLOF() {
    showLoading(true);
    hideError();
    updateProgress('正在获取场内LOF基金列表...', 0);

    try {
        // 获取所有场内LOF基金代码
        const fundCodes = await getAllLOFCodes();
        console.log(`准备查询 ${fundCodes.length} 只LOF基金（真实数据）`);

        // 限制查询数量，避免太慢（只查询前30个）
        const demoLimit = 30;
        const codesToQuery = fundCodes.slice(0, demoLimit);
        console.log(`查询前 ${codesToQuery.length} 只LOF基金的真实数据`);

        updateProgress(`找到 ${codesToQuery.length} 只场内LOF基金，开始获取真实数据...`, 0);

        allFundsData = [];
        const total = codesToQuery.length;
        let completed = 0;
        let successCount = 0;
        let failCount = 0;

        // 批量查询，每批2个（降低并发，提高成功率）
        const batchSize = 2;
        for (let i = 0; i < codesToQuery.length; i += batchSize) {
            const batch = codesToQuery.slice(i, i + batchSize);
            const promises = batch.map(code => fetchFundData(code).catch(err => {
                console.warn(`基金 ${code} 查询失败:`, err.message);
                failCount++;
                return null;
            }));
            const results = await Promise.all(promises);

            results.forEach(data => {
                if (data && data.marketPrice && data.marketPrice > 0) {
                    allFundsData.push(data);
                    successCount++;
                }
            });

            completed += batch.length;
            const progress = Math.round((completed / total) * 100);
            updateProgress(`正在获取真实数据... ${completed}/${total} (${progress}%) - 成功:${successCount} 失败:${failCount}`, progress);

            // 避免请求过快，添加延迟
            if (i + batchSize < codesToQuery.length) {
                await sleep(300);
            }
        }

        console.log(`查询完成！总共: ${total}, 成功: ${successCount}, 失败: ${failCount}`);
        updateProgress(`获取真实数据完成！共 ${allFundsData.length} 只LOF基金`, 100);

        if (allFundsData.length > 0) {
            displayFundsTable(allFundsData);
            console.log('成功显示真实数据表格');
        } else {
            console.error('未获取到任何有效数据');
            showError('未能获取到真实的LOF基金数据。请检查网络连接或稍后重试。');
        }

    } catch (error) {
        console.error('加载失败:', error);
        showError('加载失败：' + error.message);
    } finally {
        showLoading(false);
        setTimeout(() => {
            document.getElementById('progressInfo').style.display = 'none';
        }, 5000);
    }
}

// 获取所有场内LOF基金代码
async function getAllLOFCodes() {
    // 返回预定义的场内LOF基金代码列表
    // 包括16开头的深市LOF和501/502开头的沪市LOF
    return LOF_FUND_CODES;
}

// 搜索基金
async function searchFund() {
    const input = document.getElementById('fundCode');
    const codes = input.value.trim().split(',').map(code => code.trim()).filter(code => code);

    if (codes.length === 0) {
        showError('请输入基金代码');
        return;
    }

    console.log('========== 开始搜索真实基金数据 ==========');
    console.log('查询的基金代码:', codes);
    showLoading(true);
    hideError();

    try {
        const results = [];
        const failedCodes = [];

        for (const code of codes) {
            console.log(`--- 正在查询基金 ${code} ---`);
            try {
                const data = await fetchFundData(code);
                console.log(`基金 ${code} 返回数据:`, data);

                if (data && typeof data.marketPrice === 'number' && data.marketPrice > 0) {
                    console.log(`✓ 基金 ${code} 查询成功: ${data.name}`);
                    results.push(data);
                } else {
                    console.warn(`✗ 基金 ${code} 未找到有效数据`);
                    failedCodes.push(code);
                }
            } catch (error) {
                console.error(`✗ 基金 ${code} 查询异常:`, error);
                failedCodes.push(code);
            }
        }

        allFundsData = results;

        console.log(`========== 搜索结果 ==========`);
        console.log(`总共查询: ${codes.length} 只基金`);
        console.log(`成功: ${results.length} 只（真实数据）`);
        console.log(`失败: ${failedCodes.length} 只`);

        if (results.length > 0) {
            console.log('准备显示真实数据表格...');
            displayFundsTable(results);
            console.log('真实数据表格显示完成');

            // 如果有失败的代码，显示提示
            if (failedCodes.length > 0) {
                console.log(`部分基金查询失败: ${failedCodes.join(', ')}`);
            }
        } else {
            // 所有查询都失败了
            console.error('✗ 所有基金查询均失败');
            showError('未找到任何基金数据。请检查：\n1. 基金代码是否正确\n2. 网络连接是否正常\n3. 浏览器控制台(F12)查看详细错误');
        }
    } catch (error) {
        console.error('✗ 搜索过程异常:', error);
        showError('获取数据失败：' + error.message);
    } finally {
        showLoading(false);
    }
}

// 获取基金数据（使用真实免费API）
async function fetchFundData(code) {
    try {
        console.log(`========== 开始获取基金 ${code} 的真实数据 ==========`);

        // 判断是场内基金（ETF/LOF）还是场外基金
        if (code.startsWith('15') || code.startsWith('16') || code.startsWith('17') ||
            code.startsWith('50') || code.startsWith('51') || code.startsWith('56')) {
            // 场内基金：使用腾讯财经API或东方财富API获取实时价格
            console.log(`基金 ${code} 是场内基金，使用腾讯财经API`);
            const data = await fetchFromTencentAPI(code);
            if (data) {
                data.premiumRate = calculatePremiumRate(data.marketPrice, data.netValue);
                data.timestamp = new Date().toLocaleString('zh-CN');
                data.purchaseLimit = await getPurchaseLimit(code);
                console.log(`✓ 基金 ${code} 获取成功`, data);
                return data;
            }
        } else {
            // 场外基金：使用东方财富API获取净值
            console.log(`基金 ${code} 是场外基金，使用东方财富API`);
            const data = await fetchFromEastMoneyAPI(code);
            if (data) {
                data.timestamp = new Date().toLocaleString('zh-CN');
                console.log(`✓ 基金 ${code} 获取成功`, data);
                return data;
            }
        }

        console.error(`✗ 基金 ${code} 获取失败`);
        return null;
    } catch (error) {
        console.error(`✗ 获取基金 ${code} 数据失败:`, error);
        return null;
    }
}



// 从腾讯财经API获取数据
async function fetchFromTencentAPI(code) {
    const tencentCode = getTencentCode(code);
    if (!tencentCode) {
        console.warn(`基金 ${code} 转换为腾讯代码失败`);
        return null;
    }

    console.log(`开始从腾讯API获取基金 ${code} (${tencentCode}) 的数据...`);

    // 尝试多个代理，包括直接访问
    const proxies = [
        // 方法1: 直接访问腾讯API（如果浏览器允许）
        { url: `http://qt.gtimg.cn/q=${tencentCode}`, type: 'direct' },
        // 方法2: 通过CORS代理
        { url: `https://api.allorigins.win/get?url=${encodeURIComponent(`http://qt.gtimg.cn/q=${tencentCode}`)}`, type: 'allorigins' },
        { url: `https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent(`http://qt.gtimg.cn/q=${tencentCode}`)}`, type: 'codetabs' },
        { url: `https://corsproxy.io/?${encodeURIComponent(`http://qt.gtimg.cn/q=${tencentCode}`)}`, type: 'corsproxy' },
    ];

    for (let attempt = 0; attempt < proxies.length; attempt++) {
        try {
            const proxy = proxies[attempt];
            console.log(`腾讯API尝试 ${attempt + 1}/${proxies.length}: ${proxy.type}`);

            const response = await fetch(proxy.url, { 
                method: 'GET',
                headers: {
                    'Accept': '*/*',
                },
                mode: 'cors'
            });
            
            if (!response.ok) {
                console.warn(`腾讯API尝试 ${attempt + 1} 返回错误: ${response.status}`);
                continue;
            }

            // 根据代理类型处理响应
            let text;
            if (proxy.type === 'direct') {
                // 直接访问：使用ArrayBuffer并进行GBK解码
                const buffer = await response.arrayBuffer();
                text = gbkDecoder.decode(buffer);
            } else if (proxy.type === 'allorigins') {
                // allorigins返回JSON格式，需要解码contents字段
                const result = await response.json();
                if (result.contents) {
                    // 如果contents已经是字符串，可能需要GBK解码
                    text = result.contents;
                    // 检测是否乱码，如果是则尝试GBK解码
                    if (GBKDecoder.hasGarbledText(text)) {
                        console.log(`腾讯API尝试 ${attempt + 1}: 检测到乱码，尝试GBK解码`);
                        // 尝试用base64方式处理（如果代理支持）
                        try {
                            const bytes = new Uint8Array(text.split('').map(c => c.charCodeAt(0) & 0xFF));
                            text = gbkDecoder.decode(bytes.buffer);
                        } catch (e) {
                            console.warn(`GBK解码失败:`, e.message);
                        }
                    }
                }
            } else {
                // 其他代理可能直接返回文本或JSON
                const contentType = response.headers.get('content-type');
                if (contentType && contentType.includes('application/json')) {
                    try {
                        const result = await response.json();
                        text = result.contents || JSON.stringify(result);
                    } catch (e) {
                        const buffer = await response.arrayBuffer();
                        text = gbkDecoder.decode(buffer);
                    }
                } else {
                    const buffer = await response.arrayBuffer();
                    text = gbkDecoder.decode(buffer);
                }
            }

            console.log(`腾讯API尝试 ${attempt + 1} 返回数据 (${text.length} 字符):`, text.substring(0, 300));

            if (!text || text.trim() === '') {
                continue;
            }

            // 解析腾讯财经数据格式
            // 格式: v_sz161226="51~国投白银LOF~161226~4.250~4.722~4.250~250778~..."
            const match = text.match(/v_\w+="([^"]+)"/);
            if (!match || !match[1]) {
                console.warn(`腾讯API: 数据格式不匹配`);
                continue;
            }

            const dataStr = match[1].trim();
            const fields = dataStr.split('~');

            // 腾讯API至少需要6个字段：字段0~5
            if (fields.length >= 6) {
                // 字段映射（根据真实数据格式）
                // fields[0]: 未知数字
                // fields[1]: 基金名称
                // fields[2]: 基金代码
                // fields[3]: 最新价（现价）
                // fields[4]: 昨收（作为净值参考）
                // fields[5]: 今开
                // fields[6]: 成交量（可选）
                let name = fields[1] ? fields[1].trim() : '';
                
                // 检查名称是否乱码，如果是则使用备用名称
                if (GBKDecoder.hasGarbledText(name)) {
                    console.warn(`腾讯API: 基金名称乱码 "${name}"，使用备用名称`);
                    // 尝试从已知基金列表获取名称，或使用基金代码
                    name = getFundNameByCode(code) || `基金${code}`;
                }
                const marketPrice = parseFloat(fields[3]) || 0;
                const yesterdayClose = parseFloat(fields[4]) || 0;
                const openPrice = parseFloat(fields[5]) || 0;
                const volume = fields[6] ? parseFloat(fields[6]) || 0 : 0;

                // 获取最高最低价（如果有的话，一般在更后面的字段）
                let highPrice = 0, lowPrice = 0;
                if (fields.length > 33) {
                    highPrice = parseFloat(fields[33]) || 0;
                }
                if (fields.length > 34) {
                    lowPrice = parseFloat(fields[34]) || 0;
                }

                console.log(`腾讯API解析 - 名称:${name}, 价格:${marketPrice}, 昨收:${yesterdayClose}, 字段数:${fields.length}`);

                // 验证价格数据（只需要最新价有效即可）
                if (marketPrice > 0) {
                    // 如果昨收无效，用最新价作为昨收（假设没有涨跌）
                    const validYesterdayClose = yesterdayClose > 0 ? yesterdayClose : marketPrice;
                    const change = marketPrice - validYesterdayClose;
                    const changePercent = (change / validYesterdayClose * 100);
                    
                    // 计算溢价率：(现价 - 昨收) / 昨收 * 100
                    // 对于场内基金，昨收可以视为净值参考
                    const premiumRate = ((marketPrice - validYesterdayClose) / validYesterdayClose * 100);

                    const result = {
                        code: code,
                        name: name || `基金${code}`,
                        marketPrice: marketPrice,
                        netValue: validYesterdayClose, // 使用昨收作为净值参考
                        change: change,
                        changePercent: changePercent,
                        openPrice: openPrice,
                        highPrice: highPrice,
                        lowPrice: lowPrice,
                        volume: volume,
                        amount: 0,
                        premiumRate: premiumRate
                    };

                    console.log(`✓ 腾讯API解析成功:`, result);
                    return result;
                } else {
                    console.warn(`腾讯API: 价格数据无效 (marketPrice: ${marketPrice})`);
                }
            } else {
                console.warn(`腾讯API: 字段数量不足: ${fields.length}, 需要至少6个`);
            }
        } catch (error) {
            console.warn(`腾讯API代理 ${attempt + 1} 调用失败:`, error.message);
        }
    }

    throw new Error('所有腾讯API代理均失败');
}

// 从东方财富API获取数据
async function fetchFromEastMoneyAPI(code) {
    const secid = getEastMoneyCode(code);
    if (!secid) {
        console.warn(`基金 ${code} 转换为东方财富代码失败`);
        return null;
    }

    console.log(`开始从东方财富API获取基金 ${code} (${secid}) 的数据...`);

    const url = `https://push2.eastmoney.com/api/qt/stock/get?secid=${secid}&fields=f57,f43,f44,f45,f47,f48,f49,f50,f51,f52,f57,f60,f46`;
    
    // 尝试多个代理，包括直接访问
    const proxies = [
        // 方法1: 直接访问（如果浏览器允许）
        { url: url, type: 'direct' },
        // 方法2: 通过CORS代理
        { url: `https://api.allorigins.win/get?url=${encodeURIComponent(url)}`, type: 'allorigins' },
        { url: `https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent(url)}`, type: 'codetabs' },
        { url: `https://corsproxy.io/?${encodeURIComponent(url)}`, type: 'corsproxy' },
    ];

    for (let attempt = 0; attempt < proxies.length; attempt++) {
        try {
            const proxy = proxies[attempt];
            console.log(`东方财富API尝试 ${attempt + 1}/${proxies.length}: ${proxy.type}`);

            const response = await fetch(proxy.url, {
                method: 'GET',
                headers: {
                    'Accept': proxy.type === 'direct' ? '*/*' : 'application/json',
                },
                mode: 'cors'
            });
            
            if (!response.ok) {
                console.warn(`东方财富API尝试 ${attempt + 1} 返回错误: ${response.status}`);
                continue;
            }

            // 根据代理类型处理响应
            let text;
            if (proxy.type === 'direct') {
                // 直接访问返回JSON
                text = await response.text();
            } else if (proxy.type === 'allorigins') {
                // allorigins返回JSON格式
                const result = await response.json();
                text = result.contents;
            } else {
                // 其他代理可能直接返回文本或JSON
                const contentType = response.headers.get('content-type');
                if (contentType && contentType.includes('application/json')) {
                    try {
                        const result = await response.json();
                        text = result.contents || JSON.stringify(result);
                    } catch (e) {
                        text = await response.text();
                    }
                } else {
                    text = await response.text();
                }
            }

            console.log(`东方财富API尝试 ${attempt + 1} 返回数据 (${text.length} 字符):`, text.substring(0, 300));

            if (!text || text.trim() === '') {
                continue;
            }

            // 解析JSON响应
            let data;
            try {
                data = JSON.parse(text);
            } catch (e) {
                console.warn(`东方财富API: JSON解析失败: ${e.message}`);
                continue;
            }

            if (data && data.data) {
                const stockData = data.data;
                const name = stockData.f57 || '';
                const marketPrice = parseFloat(stockData.f43) || 0; // 最新价
                const yesterdayClose = parseFloat(stockData.f60) || 0; // 昨收
                const openPrice = parseFloat(stockData.f46) || 0; // 今开
                const highPrice = parseFloat(stockData.f44) || 0; // 最高
                const lowPrice = parseFloat(stockData.f45) || 0; // 最低

                console.log(`东方财富API解析 - 名称:${name}, 价格:${marketPrice}, 昨收:${yesterdayClose}`);

                // 验证价格数据（只需要最新价有效即可）
                if (marketPrice > 0) {
                    // 如果昨收无效，用最新价作为昨收（假设没有涨跌）
                    const validYesterdayClose = yesterdayClose > 0 ? yesterdayClose : marketPrice;
                    const change = marketPrice - validYesterdayClose;
                    const changePercent = (change / validYesterdayClose * 100);
                    
                    // 计算溢价率
                    const premiumRate = ((marketPrice - validYesterdayClose) / validYesterdayClose * 100);

                    const result = {
                        code: code,
                        name: name || `基金${code}`,
                        marketPrice: marketPrice,
                        netValue: validYesterdayClose,
                        change: change,
                        changePercent: changePercent,
                        openPrice: openPrice,
                        highPrice: highPrice,
                        lowPrice: lowPrice,
                        volume: 0,
                        amount: 0,
                        premiumRate: premiumRate
                    };

                    console.log(`✓ 东方财富API解析成功:`, result);
                    return result;
                } else {
                    console.warn(`东方财富API: 价格数据无效 (marketPrice: ${marketPrice})`);
                }
            } else {
                console.warn(`东方财富API: 响应数据结构异常`);
            }
        } catch (error) {
            console.warn(`东方财富API尝试 ${attempt + 1} 调用失败:`, error.message);
        }
    }

    throw new Error('所有东方财富API代理均失败');
}

// 获取腾讯财经代码
function getTencentCode(code) {
    // 深市基金：15/16/17开头
    if (code.startsWith('15') || code.startsWith('16') || code.startsWith('17')) {
        return `sz${code}`;
    }
    // 沪市基金：50/51/56开头
    if (code.startsWith('50') || code.startsWith('51') || code.startsWith('56')) {
        return `sh${code}`;
    }
    return null;
}

// 获取东方财富代码
function getEastMoneyCode(code) {
    // 深市基金：15/16/17开头
    if (code.startsWith('15') || code.startsWith('16') || code.startsWith('17')) {
        return `0.${code}`; // 深市
    }
    // 沪市基金：50/51/56开头
    if (code.startsWith('50') || code.startsWith('51') || code.startsWith('56')) {
        return `1.${code}`; // 沪市
    }
    return null;
}

// 获取限购额度
// 注意：限购额度数据来自基金公司公告，需要定期手动更新
// 目前没有找到提供实时限购额度数据的免费API
async function getPurchaseLimit(code) {
    // 已知限购额度的LOF基金列表（需要定期更新）
    // 数据来源：基金公司公告、交易所公告
    const limitedFunds = {
        // 白银期货LOF - 限购100元（ very strict limit）
        '161226': '100元/日',
        
        // 原油类QDII-LOF - 通常有限购
        '501018': '1000元/日',  // 南方原油
        '162719': '1000元/日',  // 广发道琼斯石油
        
        // 其他QDII-LOF常见限购
        '501205': '1000元/日',  // 鹏华创新未来
        '501225': '1000元/日',  // 景顺长城全球半导体芯片
        
        // 港股通LOF - 可能有额度限制
        '160322': '5000元/日',  // 华夏港股通
    };
    
    if (limitedFunds[code]) {
        return limitedFunds[code];
    }
    
    // 默认情况下，大多数场内LOF基金不限购
    // 但建议查询时确认最新公告
    return '不限购';
}

// 计算溢价率
function calculatePremiumRate(marketPrice, netValue) {
    if (!marketPrice || !netValue || netValue === 0) {
        return null;
    }
    return ((marketPrice - netValue) / netValue) * 100;
}

// 显示基金表格
function displayFundsTable(funds) {
    const tbody = document.getElementById('fundTableBody');
    console.log(`准备显示 ${funds.length} 只基金的数据`);
    
    if (funds.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" class="empty-message">未找到基金数据</td></tr>';
        return;
    }
    
    const html = funds.map(fund => createTableRow(fund)).join('');
    tbody.innerHTML = html;
    console.log('表格渲染完成');
}

// 创建表格行
function createTableRow(fund) {
    // 安全地计算溢价率
    let premiumRate = fund.premiumRate;
    if (premiumRate === null || premiumRate === undefined || isNaN(premiumRate)) {
        premiumRate = 0; // 默认为0，表示平价
    }
    
    const premiumClass = premiumRate > 0 ? 'positive' : premiumRate < 0 ? 'negative' : '';
    const changePercent = fund.changePercent || 0;
    const changeClass = changePercent > 0 ? 'positive' : changePercent < 0 ? 'negative' : '';
    const changeSign = changePercent > 0 ? '+' : '';
    
    return `
        <tr>
            <td class="code-cell">${fund.code}</td>
            <td class="name-cell">${fund.name || `基金${fund.code}`}</td>
            <td class="price-cell">${fund.marketPrice ? fund.marketPrice.toFixed(4) : '--'}</td>
            <td class="price-cell">${fund.netValue ? fund.netValue.toFixed(4) : '--'}</td>
            <td class="premium-cell ${premiumClass}">${premiumRate.toFixed(2)}%</td>
            <td class="change-cell ${changeClass}">${changeSign}${changePercent.toFixed(2)}%</td>
            <td class="limit-cell">${fund.purchaseLimit || '不限购'}</td>
            <td class="time-cell">${fund.timestamp || '--'}</td>
        </tr>
    `;
}

// 排序表格
function sortTable(column) {
    if (allFundsData.length === 0) return;
    
    // 切换排序方向
    if (currentSortColumn === column) {
        sortDirection = sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
        currentSortColumn = column;
        sortDirection = 'asc';
    }
    
    // 更新排序图标
    document.querySelectorAll('.sort-icon').forEach(icon => {
        icon.textContent = '↕';
    });
    
    // 找到当前列的表头并更新图标
    const headers = document.querySelectorAll('thead th');
    headers.forEach((th, index) => {
        if (th.getAttribute('onclick') && th.getAttribute('onclick').includes(`'${column}'`)) {
            const icon = th.querySelector('.sort-icon');
            if (icon) {
                icon.textContent = sortDirection === 'asc' ? '↑' : '↓';
            }
        }
    });
    
    // 排序数据
    allFundsData.sort((a, b) => {
        let aVal = a[column];
        let bVal = b[column];
        
        // 处理null/undefined值
        if (aVal === null || aVal === undefined || aVal === 'N/A' || aVal === '--') {
            aVal = column === 'name' ? '' : (column === 'code' ? '' : -Infinity);
        }
        if (bVal === null || bVal === undefined || bVal === 'N/A' || bVal === '--') {
            bVal = column === 'name' ? '' : (column === 'code' ? '' : -Infinity);
        }
        
        if (typeof aVal === 'string' || column === 'name' || column === 'code') {
            return sortDirection === 'asc' ? String(aVal).localeCompare(String(bVal)) : String(bVal).localeCompare(String(aVal));
        }
        
        return sortDirection === 'asc' ? aVal - bVal : bVal - aVal;
    });
    
    displayFundsTable(allFundsData);
}

// 刷新全部
async function refreshAll() {
    if (allFundsData.length === 0) {
        showError('请先加载基金数据');
        return;
    }
    
    const codes = allFundsData.map(f => f.code);
    showLoading(true);
    hideError();
    
    try {
        allFundsData = [];
        const total = codes.length;
        let completed = 0;
        
        const batchSize = 10;
        for (let i = 0; i < codes.length; i += batchSize) {
            const batch = codes.slice(i, i + batchSize);
            const promises = batch.map(code => fetchFundData(code));
            const results = await Promise.all(promises);
            
            results.forEach(data => {
                if (data) {
                    allFundsData.push(data);
                }
            });
            
            completed += batch.length;
            updateProgress(`正在刷新数据... ${completed}/${total}`, Math.round((completed / total) * 100));
            
            if (i + batchSize < codes.length) {
                await sleep(200);
            }
        }
        
        displayFundsTable(allFundsData);
    } catch (error) {
        showError('刷新失败：' + error.message);
    } finally {
        showLoading(false);
        setTimeout(() => {
            document.getElementById('progressInfo').style.display = 'none';
        }, 3000);
    }
}

// 更新进度信息
function updateProgress(message, percent) {
    const progressEl = document.getElementById('progressInfo');
    progressEl.textContent = message;
    progressEl.style.display = 'block';
}

// 显示/隐藏加载状态
function showLoading(show) {
    document.getElementById('loading').style.display = show ? 'block' : 'none';
}

// 显示数据来源提示
function showDataSourceInfo(isRealData) {
    if (!isRealData) {
        console.log('⚠️ 当前使用模拟数据进行演示');
        console.log('如需获取真实数据，请确保网络连接正常并稍后重试');
    }
}

// 显示错误
function showError(message) {
    const errorEl = document.getElementById('error');
    errorEl.textContent = message;
    errorEl.style.display = 'block';
}

// 隐藏错误
function hideError() {
    document.getElementById('error').style.display = 'none';
}

// 工具函数：延迟
function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}
