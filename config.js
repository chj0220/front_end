// PC Builder API 설정 파일
// 실제 사용시 이 파일의 값들을 백엔드 서버 정보로 변경하세요

const API_CONFIG = {
    // 백엔드 서버 기본 URL
    BASE_URL: 'https://api.openai.com/v1',
    
    // API 키 (백엔드에서 제공하는 키)
    API_KEY: 'CsCYSvVne5dEsFunLlscEAM2tdgRKoKBnn7oQi2CcqYszEaQ2uFRFxb6IWjyjWioGfnBcTLB3JT3BlbkFJRo7urzVu9ANUOK2j_ORj3afuyrGSU2CO9bqvMwvsENOedHp7vy0yzJchPdTTQsUP4feVXTYL8A',
    
    // API 엔드포인트들
    ENDPOINTS: {
        // OpenAI Chat Completions API
        CHAT: '/chat/completions',
        
        // 기타 OpenAI API들
        MODELS: '/models',
        COMPLETIONS: '/completions',
        
        // PC Builder 전용 엔드포인트 (백엔드 서버 필요시)
        LOGIN: '/auth/login',
        REGISTER: '/auth/register',
        PRODUCTS: '/products',
        ESTIMATE: '/estimate'
    },
    
    // 요청 타임아웃 (밀리초)
    TIMEOUT: 10000,
    
    // 재시도 설정
    RETRY: {
        MAX_ATTEMPTS: 3,
        DELAY: 1000
    }
};

// 환경별 설정
const ENV_CONFIG = {
    development: {
        BASE_URL: 'http://localhost:3000/api',
        API_KEY: 'dev-api-key',
        DEBUG: true
    },
    production: {
        BASE_URL: 'https://api.pcbuilder.com/api',
        API_KEY: 'prod-api-key',
        DEBUG: false
    },
    staging: {
        BASE_URL: 'https://staging-api.pcbuilder.com/api',
        API_KEY: 'staging-api-key',
        DEBUG: true
    }
};

// 현재 환경 설정 (개발/스테이징/프로덕션)
const CURRENT_ENV = 'development'; // OpenAI API 사용

// 최종 설정 객체
const FINAL_CONFIG = {
    ...API_CONFIG,
    ...ENV_CONFIG[CURRENT_ENV]
};

// 설정 내보내기
if (typeof module !== 'undefined' && module.exports) {
    module.exports = FINAL_CONFIG;
} else {
    window.API_CONFIG = FINAL_CONFIG;
}
