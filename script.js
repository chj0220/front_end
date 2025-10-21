// PC Builder - JavaScript 기능

// API 설정은 config.js에서 가져옵니다
// config.js 파일에서 API_CONFIG를 설정하세요

// API 통신을 위한 서비스 클래스
class APIService {
    constructor() {
        this.baseURL = API_CONFIG.BASE_URL;
        this.apiKey = API_CONFIG.API_KEY;
    }

    // 공통 헤더 설정 (OpenAI API 형식)
    getHeaders() {
        return {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${this.apiKey}`
        };
    }

    // 공통 API 요청 메서드
    async request(endpoint, options = {}) {
        const url = `${this.baseURL}${endpoint}`;
        const config = {
            headers: this.getHeaders(),
            ...options
        };

        try {
            const response = await fetch(url, config);
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            const data = await response.json();
            return { success: true, data };
        } catch (error) {
            console.error('API 요청 실패:', error);
            return { 
                success: false, 
                error: error.message,
                message: this.getErrorMessage(error)
            };
        }
    }

    // 에러 메시지 처리
    getErrorMessage(error) {
        if (error.message.includes('401')) {
            return '인증이 필요합니다. 다시 로그인해주세요.';
        } else if (error.message.includes('403')) {
            return '접근 권한이 없습니다.';
        } else if (error.message.includes('404')) {
            return '요청한 리소스를 찾을 수 없습니다.';
        } else if (error.message.includes('500')) {
            return '서버 오류가 발생했습니다. 잠시 후 다시 시도해주세요.';
        } else {
            return '네트워크 오류가 발생했습니다. 인터넷 연결을 확인해주세요.';
        }
    }

    // 로그인 API
    async login(email, password) {
        return await this.request(API_CONFIG.ENDPOINTS.LOGIN, {
            method: 'POST',
            body: JSON.stringify({ email, password })
        });
    }

    // 회원가입 API
    async register(name, email, password) {
        return await this.request(API_CONFIG.ENDPOINTS.REGISTER, {
            method: 'POST',
            body: JSON.stringify({ name, email, password })
        });
    }

    // 챗봇 메시지 전송 API (OpenAI Chat Completions)
    async sendChatMessage(message) {
        const prompt = `당신은 PC 견적 전문가입니다. 사용자의 요청에 따라 적절한 PC 견적을 제공해주세요.
        
사용자 요청: ${message}

다음 형식으로 응답해주세요:
💻 **추천 사양**
• CPU: [CPU 모델]
• GPU: [GPU 모델] 
• RAM: [메모리 용량]
• SSD: [저장장치 용량]
• 기타: [기타 부품]

💰 **예상 가격: [가격]**

[추가 설명 및 추천 이유]`;

        return await this.request(API_CONFIG.ENDPOINTS.CHAT, {
            method: 'POST',
            body: JSON.stringify({
                model: "gpt-3.5-turbo",
                messages: [
                    {
                        role: "system",
                        content: "당신은 PC 견적 전문가입니다. 사용자의 요청에 따라 적절한 PC 견적을 제공해주세요."
                    },
                    {
                        role: "user",
                        content: message
                    }
                ],
                max_tokens: 1000,
                temperature: 0.7
            })
        });
    }

    // 제품 목록 조회 API
    async getProducts(category = '') {
        const endpoint = category ? 
            `${API_CONFIG.ENDPOINTS.PRODUCTS}?category=${category}` : 
            API_CONFIG.ENDPOINTS.PRODUCTS;
        return await this.request(endpoint, {
            method: 'GET'
        });
    }

    // 견적 요청 API (OpenAI Chat Completions 사용)
    async requestEstimate(requirements) {
        const query = requirements.query || requirements;
        return await this.sendChatMessage(query);
    }
}

// API 서비스 인스턴스 생성
const apiService = new APIService();

// 알림 시스템
function showNotification(message, type = 'info') {
    // 기존 알림 제거
    const existingNotification = document.querySelector('.notification');
    if (existingNotification) {
        existingNotification.remove();
    }

    // 알림 요소 생성
    const notification = document.createElement('div');
    notification.className = 'notification fixed top-4 right-4 z-50 max-w-sm p-4 rounded-lg shadow-lg transition-all duration-300 transform translate-x-full';
    
    // 타입별 스타일 설정
    const styles = {
        success: 'bg-green-500 text-white',
        error: 'bg-red-500 text-white',
        warning: 'bg-yellow-500 text-black',
        info: 'bg-blue-500 text-white'
    };
    
    notification.className += ` ${styles[type] || styles.info}`;
    notification.innerHTML = `
        <div class="flex items-center justify-between">
            <span class="tilt-warp text-sm font-medium">${message}</span>
            <button class="ml-4 text-white hover:text-gray-200" onclick="this.parentElement.parentElement.remove()">
                <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                    <path fill-rule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clip-rule="evenodd"></path>
                </svg>
            </button>
        </div>
    `;
    
    document.body.appendChild(notification);
    
    // 애니메이션으로 표시
    setTimeout(() => {
        notification.classList.remove('translate-x-full');
    }, 100);
    
    // 자동 제거 (5초 후)
    setTimeout(() => {
        if (notification.parentElement) {
            notification.classList.add('translate-x-full');
            setTimeout(() => {
                if (notification.parentElement) {
                    notification.remove();
                }
            }, 300);
        }
    }, 5000);
}

// 로그인 상태 확인 및 버튼 업데이트 (UserManager 사용)
function updateLoginButton() {
    if (userManager.isLoggedIn()) {
        const currentUser = userManager.getCurrentUser();
        // 로그인된 상태 - 로그아웃 버튼으로 변경
        const loginButtons = document.querySelectorAll('button[style*="background-color: var(--figma-black)"]');
        loginButtons.forEach(button => {
            if (button.textContent.includes('로그인')) {
                button.textContent = `${currentUser.name}님`;
                button.onclick = logout;
            }
        });
    }
}

// 로그아웃 기능 (UserManager 사용)
function logout() {
    userManager.logout();
    showNotification('로그아웃되었습니다.', 'info');
    
    // 로그인 버튼으로 되돌리기
    const loginButtons = document.querySelectorAll('button[style*="background-color: var(--figma-black)"]');
    loginButtons.forEach(button => {
        if (button.textContent.includes('님')) {
            button.textContent = '로그인';
            button.onclick = null;
        }
    });
}

// 사용자 데이터 관리 시스템
class UserManager {
    constructor() {
        this.currentUser = null;
        this.loadCurrentUser();
    }
    
    // 현재 사용자 로드
    loadCurrentUser() {
        const token = localStorage.getItem('userToken');
        const email = localStorage.getItem('userEmail');
        const name = localStorage.getItem('userName');
        
        if (token && email && name) {
            this.currentUser = {
                token: token,
                email: email,
                name: name
            };
        }
    }
    
    // 사용자 로그인
    login(email, password) {
        const users = JSON.parse(localStorage.getItem('users') || '[]');
        const user = users.find(u => u.email === email && u.password === password);
        
        if (user) {
            this.currentUser = {
                token: 'local-token-' + Date.now(),
                email: user.email,
                name: user.name,
                id: user.id
            };
            
            // 로컬 스토리지에 저장
            localStorage.setItem('userToken', this.currentUser.token);
            localStorage.setItem('userEmail', this.currentUser.email);
            localStorage.setItem('userName', this.currentUser.name);
            localStorage.setItem('userId', this.currentUser.id);
            
            return { success: true, user: this.currentUser };
        }
        
        return { success: false, message: '이메일 또는 비밀번호가 올바르지 않습니다.' };
    }
    
    // 사용자 회원가입
    register(name, email, password) {
        const users = JSON.parse(localStorage.getItem('users') || '[]');
        
        // 이메일 중복 확인
        if (users.find(u => u.email === email)) {
            return { success: false, message: '이미 가입된 이메일입니다.' };
        }
        
        // 새 사용자 생성
        const newUser = {
            id: Date.now(),
            name: name,
            email: email,
            password: password,
            createdAt: new Date().toISOString(),
            preferences: {
                budget: null,
                purpose: null,
                favoriteBrands: []
            }
        };
        
        users.push(newUser);
        localStorage.setItem('users', JSON.stringify(users));
        
        return { success: true, user: newUser };
    }
    
    // 사용자 로그아웃
    logout() {
        this.currentUser = null;
        localStorage.removeItem('userToken');
        localStorage.removeItem('userEmail');
        localStorage.removeItem('userName');
        localStorage.removeItem('userId');
    }
    
    // 로그인 상태 확인
    isLoggedIn() {
        return this.currentUser !== null;
    }
    
    // 현재 사용자 정보 가져오기
    getCurrentUser() {
        return this.currentUser;
    }
    
    // 사용자 설정 업데이트
    updatePreferences(preferences) {
        if (!this.currentUser) return false;
        
        const users = JSON.parse(localStorage.getItem('users') || '[]');
        const userIndex = users.findIndex(u => u.email === this.currentUser.email);
        
        if (userIndex !== -1) {
            users[userIndex].preferences = { ...users[userIndex].preferences, ...preferences };
            localStorage.setItem('users', JSON.stringify(users));
            return true;
        }
        
        return false;
    }
    
    // 사용자 설정 가져오기
    getPreferences() {
        if (!this.currentUser) return null;
        
        const users = JSON.parse(localStorage.getItem('users') || '[]');
        const user = users.find(u => u.email === this.currentUser.email);
        
        return user ? user.preferences : null;
    }
    
    // 사용자 견적 기록 저장
    saveEstimate(estimate) {
        if (!this.currentUser) return false;
        
        const users = JSON.parse(localStorage.getItem('users') || '[]');
        const userIndex = users.findIndex(u => u.email === this.currentUser.email);
        
        if (userIndex !== -1) {
            if (!users[userIndex].estimates) {
                users[userIndex].estimates = [];
            }
            
            users[userIndex].estimates.push({
                id: Date.now(),
                query: estimate.query,
                response: estimate.response,
                createdAt: new Date().toISOString()
            });
            
            localStorage.setItem('users', JSON.stringify(users));
            return true;
        }
        
        return false;
    }
    
    // 사용자 견적 기록 가져오기
    getEstimates() {
        if (!this.currentUser) return [];
        
        const users = JSON.parse(localStorage.getItem('users') || '[]');
        const user = users.find(u => u.email === this.currentUser.email);
        
        return user ? (user.estimates || []) : [];
    }
}

// 사용자 관리자 인스턴스 생성
const userManager = new UserManager();

// 페이지 로드시 로그인 상태 확인
document.addEventListener('DOMContentLoaded', () => {
    updateLoginButton();
});

// 다크모드 토글 기능
const darkModeToggle = document.getElementById('darkModeToggle');
const darkModeToggleLogin = document.getElementById('darkModeToggleLogin');
const html = document.documentElement;

// 로컬 스토리지에서 다크모드 상태 확인
const isDarkMode = localStorage.getItem('darkMode') === 'true';

if (isDarkMode) {
    html.classList.add('dark');
}

// 다크모드 토글 함수
const toggleDarkMode = () => {
    html.classList.toggle('dark');
    const isDark = html.classList.contains('dark');
    localStorage.setItem('darkMode', isDark);
};

darkModeToggle.addEventListener('click', toggleDarkMode);
darkModeToggleLogin.addEventListener('click', toggleDarkMode);

// 로그인 화면 전환 기능
const loginButton = document.querySelector('button[style*="background-color: var(--figma-black)"]');
const loginScreen = document.getElementById('loginScreen');
const backToMainButton = document.getElementById('backToMain');
const loginSubmitButton = document.getElementById('loginSubmit');

// 로그인 버튼 클릭시 로그인 화면 표시
loginButton.addEventListener('click', () => {
    loginScreen.classList.remove('hidden');
});

// 뒤로가기 버튼 클릭시 메인 화면으로 돌아가기
backToMainButton.addEventListener('click', () => {
    loginScreen.classList.add('hidden');
});

// 로그인 폼 제출 (UserManager 사용)
loginSubmitButton.addEventListener('click', () => {
    const email = document.querySelector('input[type="email"]').value;
    const password = document.querySelector('input[type="password"]').value;
    
    if (!email || !password) {
        showNotification('이메일과 비밀번호를 입력해주세요.', 'error');
        return;
    }

    const result = userManager.login(email, password);
    
    if (result.success) {
        showNotification(`로그인 성공! 환영합니다, ${result.user.name}님`, 'success');
        loginScreen.classList.add('hidden');
        
        // 로그인 버튼 텍스트 변경
        updateLoginButton();
        
        // 폼 초기화
        document.querySelector('input[type="email"]').value = '';
        document.querySelector('input[type="password"]').value = '';
    } else {
        showNotification(result.message, 'error');
    }
});

// 검색 기능
const searchInput = document.querySelector('input[type="text"]');
const searchButton = document.querySelector('main button');

searchButton.addEventListener('click', async () => {
    const query = searchInput.value.trim();
    if (!query) return;

    // 로딩 상태 표시
    const originalText = searchButton.textContent;
    searchButton.textContent = '분석 중...';
    searchButton.disabled = true;

    try {
        // 견적 요청 API 호출
        const result = await apiService.requestEstimate({ query });
        
        if (result.success) {
            // 챗봇 화면으로 이동
            chatbotScreen.classList.remove('hidden');
            // 기존 메시지 초기화
            chatMessages.innerHTML = '';
            // 사용자 질문과 AI 응답 추가
            addUserMessage(query);
            // OpenAI API 응답에서 메시지 추출
            const aiResponse = result.data.choices?.[0]?.message?.content || 
                             result.data.estimate || 
                             result.data.response;
            addAIMessage(aiResponse);
        } else {
            // API 실패시 기본 동작
            chatbotScreen.classList.remove('hidden');
            chatMessages.innerHTML = '';
            addUserMessage(query);
            addAIMessage(getAIResponse(query));
            showNotification('견적 서비스에 일시적인 문제가 있습니다. 기본 응답을 제공합니다.', 'warning');
        }
    } catch (error) {
        // 에러 발생시 기본 동작
        chatbotScreen.classList.remove('hidden');
        chatMessages.innerHTML = '';
        addUserMessage(query);
        addAIMessage(getAIResponse(query));
        showNotification('네트워크 오류가 발생했습니다. 기본 응답을 제공합니다.', 'error');
    } finally {
        // 로딩 상태 해제
        searchButton.textContent = originalText;
        searchButton.disabled = false;
    }
});

// Enter 키로 검색
searchInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        searchButton.click();
    }
});

// 반응형 네비게이션 (모바일용)
const createMobileMenu = () => {
    const header = document.querySelector('header');
    const nav = header.querySelector('nav');
    
    if (window.innerWidth < 768) {
        if (!document.querySelector('.mobile-menu')) {
            const mobileMenu = document.createElement('div');
            mobileMenu.className = 'mobile-menu md:hidden p-4';
            mobileMenu.style.backgroundColor = 'var(--figma-white)';
            mobileMenu.style.borderTop = '1px solid var(--figma-border)';
            mobileMenu.innerHTML = `
                <div class="flex flex-col space-y-4">
                    <a href="#" class="tilt-warp text-xl font-normal" style="color: var(--figma-gray-500);">견적</a>
                    <a href="#" class="tilt-warp text-xl font-normal" style="color: var(--figma-gray-500);">제품</a>
                    <a href="#" class="tilt-warp text-xl font-normal" style="color: var(--figma-gray-500);">전문가 추천</a>
                </div>
            `;
            header.appendChild(mobileMenu);
        }
    } else {
        const mobileMenu = document.querySelector('.mobile-menu');
        if (mobileMenu) {
            mobileMenu.remove();
        }
    }
};

// 초기 로드 및 리사이즈 이벤트
createMobileMenu();
window.addEventListener('resize', createMobileMenu);

// 챗봇 화면 기능
const chatbotScreen = document.getElementById('chatbotScreen');
const backToMainFromChatButton = document.getElementById('backToMainFromChat');
const darkModeToggleChatbot = document.getElementById('darkModeToggleChatbot');
const chatInput = document.getElementById('chatInput');
const sendMessageButton = document.getElementById('sendMessage');
const chatMessages = document.getElementById('chatMessages');

// 질문하기 버튼 클릭시 챗봇 화면 표시
searchButton.addEventListener('click', () => {
    const query = searchInput.value.trim();
    if (query) {
        chatbotScreen.classList.remove('hidden');
        // 기존 메시지에 사용자 질문 추가
        addUserMessage(query);
    }
});

// 뒤로가기 버튼 클릭시 메인 화면으로 돌아가기
backToMainFromChatButton.addEventListener('click', () => {
    chatbotScreen.classList.add('hidden');
});

// 챗봇 다크모드 토글
darkModeToggleChatbot.addEventListener('click', toggleDarkMode);

// 메시지 전송 기능 (API 연동)
sendMessageButton.addEventListener('click', async () => {
    const message = chatInput.value.trim();
    if (!message) return;

    // 사용자 메시지 추가
    addUserMessage(message);
    chatInput.value = '';
    
    // 로딩 상태 표시
    const originalText = sendMessageButton.innerHTML;
    sendMessageButton.innerHTML = '<div class="animate-spin rounded-full h-6 w-6 border-b-2 border-white"></div>';
    sendMessageButton.disabled = true;

    try {
        // AI API 호출
        const result = await apiService.sendChatMessage(message);
        
        if (result.success) {
            // OpenAI API 응답에서 메시지 추출
            const aiResponse = result.data.choices?.[0]?.message?.content || 
                             result.data.response || 
                             result.data.message;
            addAIMessage(aiResponse);
        } else {
            // API 실패시 기본 응답
            addAIMessage(getAIResponse(message));
            showNotification('AI 서비스에 일시적인 문제가 있습니다. 기본 응답을 제공합니다.', 'warning');
        }
    } catch (error) {
        // 에러 발생시 기본 응답
        addAIMessage(getAIResponse(message));
        showNotification('네트워크 오류가 발생했습니다. 기본 응답을 제공합니다.', 'error');
    } finally {
        // 로딩 상태 해제
        sendMessageButton.innerHTML = originalText;
        sendMessageButton.disabled = false;
    }
});

// Enter 키로 메시지 전송
chatInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        sendMessageButton.click();
    }
});

// 사용자 메시지 추가
function addUserMessage(message) {
    const messageDiv = document.createElement('div');
    messageDiv.className = 'flex justify-end';
    const isDark = document.documentElement.classList.contains('dark');
    const bgColor = isDark ? '#333333' : '#d2e0ff';
    const textColor = isDark ? '#ffffff' : '#000000';
    
    messageDiv.innerHTML = `
        <div class="chat-message-user rounded-2xl px-4 py-3 max-w-md" style="background-color: ${bgColor};">
            <p class="tilt-warp text-lg" style="font-size: 23px; color: ${textColor};">
                "${message}"
            </p>
        </div>
    `;
    chatMessages.appendChild(messageDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

// AI 메시지 추가
function addAIMessage(message) {
    const messageDiv = document.createElement('div');
    messageDiv.className = 'flex justify-start';
    const isDark = document.documentElement.classList.contains('dark');
    const bgColor = isDark ? '#333333' : '#d2e0ff';
    const textColor = isDark ? '#ffffff' : '#000000';
    
    messageDiv.innerHTML = `
        <div class="flex items-start space-x-3">
            <div class="w-12 h-12 rounded-full bg-blue-500 flex items-center justify-center flex-shrink-0">
                <span class="text-white font-bold text-lg">AI</span>
            </div>
            <div class="chat-message-ai rounded-2xl px-4 py-3 max-w-md" style="background-color: ${bgColor};">
                <p class="tilt-warp text-lg" style="font-size: 23px; color: ${textColor};">
                    ${message}
                </p>
            </div>
        </div>
    `;
    chatMessages.appendChild(messageDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

// 회원가입 화면 기능
const signupScreen = document.getElementById('signupScreen');
const backToMainFromSignupButton = document.getElementById('backToMainFromSignup');
const darkModeToggleSignup = document.getElementById('darkModeToggleSignup');
const signupSubmitButton = document.getElementById('signupSubmit');
const goToLoginButton = document.getElementById('goToLogin');

// 회원가입 버튼 클릭시 회원가입 화면 표시 (로그인 화면에서)
const signupLinkInLogin = document.querySelector('#loginScreen button[style*="color: #155dfc"]');
if (signupLinkInLogin) {
    signupLinkInLogin.addEventListener('click', () => {
        loginScreen.classList.add('hidden');
        signupScreen.classList.remove('hidden');
    });
}

// 뒤로가기 버튼 클릭시 메인 화면으로 돌아가기
backToMainFromSignupButton.addEventListener('click', () => {
    signupScreen.classList.add('hidden');
});

// 회원가입 다크모드 토글
darkModeToggleSignup.addEventListener('click', toggleDarkMode);

// 로그인으로 이동 버튼
goToLoginButton.addEventListener('click', () => {
    signupScreen.classList.add('hidden');
    loginScreen.classList.remove('hidden');
});

// 회원가입 폼 제출 (UserManager 사용)
signupSubmitButton.addEventListener('click', () => {
    const name = document.getElementById('signupName').value;
    const email = document.getElementById('signupEmail').value;
    const password = document.getElementById('signupPassword').value;
    const confirmPassword = document.getElementById('signupConfirmPassword').value;
    
    // 유효성 검사
    if (!name || !email || !password || !confirmPassword) {
        showNotification('모든 필드를 입력해주세요.', 'error');
        return;
    }
    
    if (password !== confirmPassword) {
        showNotification('비밀번호가 일치하지 않습니다.', 'error');
        return;
    }
    
    if (password.length < 6) {
        showNotification('비밀번호는 6자 이상이어야 합니다.', 'error');
        return;
    }
    
    // 이메일 형식 검사
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        showNotification('올바른 이메일 형식을 입력해주세요.', 'error');
        return;
    }

    const result = userManager.register(name, email, password);
    
    if (result.success) {
        showNotification(`회원가입 성공! 환영합니다, ${name}님!`, 'success');
        signupScreen.classList.add('hidden');
        
        // 폼 초기화
        document.getElementById('signupName').value = '';
        document.getElementById('signupEmail').value = '';
        document.getElementById('signupPassword').value = '';
        document.getElementById('signupConfirmPassword').value = '';
        
        // 자동으로 로그인 화면으로 이동
        setTimeout(() => {
            loginScreen.classList.remove('hidden');
        }, 1000);
    } else {
        showNotification(result.message, 'error');
    }
});

// AI 응답 생성 (간단한 시뮬레이션)
function getAIResponse(userMessage) {
    const responses = {
        '롤': '롤(리그 오브 레전드)을 위한 PC 견적을 추천드릴게요!<br><br>💻 **추천 사양**<br>• CPU: AMD Ryzen 5 5600G<br>• GPU: GTX 1660 Super<br>• RAM: 16GB DDR4<br>• SSD: 500GB NVMe<br><br>💰 **예상 가격: 80만원**<br><br>이 사양으로 롤을 고화질로 원활하게 즐길 수 있습니다!',
        '게임': '게임용 PC 견적을 추천드릴게요!<br><br>🎮 **추천 사양**<br>• CPU: Intel i5-12400F<br>• GPU: RTX 3060<br>• RAM: 16GB DDR4<br>• SSD: 1TB NVMe<br><br>💰 **예상 가격: 120만원**<br><br>최신 게임들을 고화질로 즐길 수 있는 사양입니다!',
        '저가': '저가형 PC 견적을 추천드릴게요!<br><br>💡 **추천 사양**<br>• CPU: AMD Ryzen 3 3200G<br>• GPU: 내장 그래픽<br>• RAM: 8GB DDR4<br>• SSD: 250GB<br><br>💰 **예상 가격: 40만원**<br><br>일반적인 업무와 가벼운 게임에 적합합니다!',
        '고사양': '고사양 PC 견적을 추천드릴게요!<br><br>🚀 **추천 사양**<br>• CPU: Intel i7-13700K<br>• GPU: RTX 4070<br>• RAM: 32GB DDR5<br>• SSD: 2TB NVMe<br><br>💰 **예상 가격: 250만원**<br><br>최고급 게임과 작업에 최적화된 사양입니다!'
    };
    
    // 키워드 기반 응답
    for (const [keyword, response] of Object.entries(responses)) {
        if (userMessage.includes(keyword)) {
            return response;
        }
    }
    
    // 기본 응답
    return `"${userMessage}"에 대한 PC 견적을 분석하고 있습니다...<br><br>💻 **추천 사양**<br>• CPU: AMD Ryzen 5 5600X<br>• GPU: RTX 3060<br>• RAM: 16GB DDR4<br>• SSD: 500GB NVMe<br><br>💰 **예상 가격: 100만원**<br><br>더 구체적인 요구사항을 알려주시면 더 정확한 견적을 제공해드릴 수 있습니다!`;
}








