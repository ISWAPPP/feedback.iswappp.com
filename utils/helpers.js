function getClientIP(req) {
    return req.headers['cf-connecting-ip'] || req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || req.ip || '0.0.0.0';
}

function containsSpam(text) {
    if (!text) return false;
    
    // Check for too many links (max 3)
    const urlRegex = /https?:\/\/[^\s]+/g;
    const links = text.match(urlRegex) || [];
    if (links.length > 3) return true;

    const lower = text.toLowerCase();
    const spamKeywords = [
        'casino', 'poker', 'viagra', 'cialis', 'buy now', 'click here',
        'free money', 'earn money', 'make money', 'work from home',
        'bitcoin', 'crypto investment', 'loan offer', 'prize winner',
        'congratulations you', 'seo services', 'backlinks'
    ];
    return spamKeywords.some(kw => lower.includes(kw));
}

module.exports = { getClientIP, containsSpam };
