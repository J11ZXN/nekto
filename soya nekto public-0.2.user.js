// ==UserScript==
// @name         soya nekto public
// @namespace    http://tampermonkey.net/
// @version      0.2
// @description  super soya
// @author       @soeviy nekto
// @match        https://nekto.me/audiochat
// @grant        none
// @license      MIT
// ==/UserScript==

/* ======= Nekto Privacy & Anti-FP Layer (Chrome) ======= */
(function(){

  (function(){
    const OrigWS = window.WebSocket;
    if (!OrigWS) return;
    const send = OrigWS.prototype.send;
    OrigWS.prototype.send = function(data){
      try{
        let obj=null;
        if (typeof data === 'string'){ try{ obj = JSON.parse(data); }catch(_){ } }
        if (obj && (obj.type==='register' || obj.event==='register')){
          obj.userId = TAB_USER_ID;
          if (CFG.sanitizeRegister){
            delete obj.version; delete obj.capabilities; delete obj.timezone;
          }
          data = JSON.stringify(obj);
        }
      }catch(e){}
      return send.call(this, data);
    };
  })();

  try {
    Object.defineProperty(Document.prototype, 'cookie', { get(){return '';}, set(){return true;}, configurable:true });
  } catch(_) {}
})();

let recognition = null;
let micStream = null;
let isVoiceControlEnabled = true;
const VOICE_COMMANDS = {
    skip: ['пропустить','далее','next'],
    stop: ['стоп','остановить'],
    start: ['старт','начать','запуск']
};
async function getMicStream() {
    try {
        micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (err) {
        console.error('Нет доступа к микрофону:', err);
    }
}
async function initSpeechRecognition() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
        console.warn("SpeechRecognition API не поддерживается в этом браузере");
        return;
    }
    if (!micStream) await getMicStream();
    recognition = new SR();
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.lang = 'ru-RU';
    recognition.onresult = (event) => {
        if (!isVoiceControlEnabled) return;
        const transcript = event.results[event.results.length - 1][0].transcript.trim().toLowerCase();
        console.log('🎤 Распознано:', transcript);
        if (VOICE_COMMANDS.skip.some(cmd => transcript.includes(cmd))) {
            console.log('➡️ Команда: пропустить');
        } else if (VOICE_COMMANDS.stop.some(cmd => transcript.includes(cmd))) {
            console.log('🛑 Команда: стоп');
        } else if (VOICE_COMMANDS.start.some(cmd => transcript.includes(cmd))) {
            console.log('▶️ Команда: старт');
        }
    };
    recognition.onerror = (event) => {
        if (event.error !== 'aborted' && isVoiceControlEnabled) {
            setTimeout(() => recognition.start(), 200);
        }
    };
    recognition.onend = () => {
        if (isVoiceControlEnabled) {
            setTimeout(() => recognition.start(), 200);
        }
    };
    recognition.start();
    console.log("🎤 Голосовое управление запущено");
}
(function() {
    'use strict';
    const START_CONVERSATION_SOUND_URL = ''; // Ссылка на звук начала разговора
    const END_CONVERSATION_SOUND_URL = ''; // Ссылка на звук окончания разговора
    const START_SOUND_VOLUME = 0.5; // Громкость звука начала разговора (0.0 - 1.0)
    const END_SOUND_VOLUME = 0.7; // Громкость звука окончания разговора (0.0 - 1.0)
    const VOICE_COMMANDS = {
        skip: ['скип', 'skip', 'скиф', 'скипнуть', 'кефир', 'позор'],
        stop: ['завершить', 'остановить', 'закончить', 'кумыс'],
        start: ['чат']
    };
    const TARGET_VOLUME = 50; // Целевая громкость звука в процентах (0-100), к которой стремится автогромкость
    const MIN_VOLUME = 10; // Минимально допустимая громкость в процентах (0-100), ниже которой автогромкость не опустит звук
    const MAX_VOLUME = 90; // Максимально допустимая громкость в процентах (0-100), выше которой автогромкость не поднимет звук
    const TRANSITION_DURATION = 1000; // Длительность плавного перехода громкости в миллисекундах (1000 мс = 1 секунда)
    const VOLUME_CHECK_INTERVAL = 200; // Интервал проверки громкости в миллисекундах (как часто анализируется уровень звука)
    const HOLD_DURATION = 5000; // Время удержания текущей громкости в миллисекундах после громкого звука (5000 мс = 5 секунд)
    const SILENCE_THRESHOLD = 5; // Порог тишины в процентах (0-100), ниже которого звук считается слишком тихим
    const HISTORY_SIZE = 15; // Размер истории измерений громкости (количество последних значений для усреднения)
    const THEMES = {
        'Original': null,
        'REXAB COF black': 'https://raw.githubusercontent.com/foamson/test1/refs/heads/main/COF.css',
        'REXAB COF grey': 'https://raw.githubusercontent.com/foamson/test1/refs/heads/main/2132131%20(1).css',
        'REXAB SH': 'https://raw.githubusercontent.com/foamson/test1/refs/heads/main/%D1%83%D1%83%D1%83.css',
    };
    const settings = {
    enableLoopback: loadSetting('enableLoopback', false),
    autoGainControl: loadSetting('autoGainControl', false),
    noiseSuppression: loadSetting('noiseSuppression', false), // 🚫 выкл
    echoCancellation: loadSetting('echoCancellation', false),
    gainValue: loadSetting('gainValue', 1.5, parseFloat),
    voiceControl: loadSetting('voiceControl', true), // ✅ вкл
    autoVolume: loadSetting('autoVolume', false),   // 🚫 выкл
    voicePitch: loadSetting('voicePitch', false),
    pitchLevel: loadSetting('pitchLevel', 0, parseFloat),
    conversationCount: loadSetting('conversationCount', 0, parseInt),
    conversationStats: loadSetting('conversationStats', {
        over5min: 0,
        over15min: 0,
        over30min: 0,
        over1hour: 0,
        over2hours: 0,
        over3hours: 0,
        over5hours: 0
    }),
    selectedTheme: loadSetting('selectedTheme', 'REXAB COF black') // 🎨 по умолчанию чёрная
};
    let isAutoModeEnabled = true;
    let isVoiceControlEnabled = settings.voiceControl;
    let observer = null;
    let globalStream = null;
    let audioContext = null;
    let gainNode = null;
    let micStream = null;
    let recognition = null;
    let voiceHintElement = null;
    let remoteAudioContext = null;
    let volumeAnalyser = null;
    let volumeCheckIntervalId = null;
    let lastLoudTime = 0;
    let volumeHistory = [];
    let lastAdjustedVolume = TARGET_VOLUME;
    let pitchNode = null;
    let pitchAudioContext = null;
    let pitchSource = null;
    let pitchWorkletNode = null;
    let conversationTimer = null;
    let currentConversationStart = null;
    let isConversationActive = false;
    let isMicMuted = false;
    let isHeadphonesMuted = false;
    let currentThemeLink = null;
    const endConversationAudio = new Audio(END_CONVERSATION_SOUND_URL);
    endConversationAudio.volume = END_SOUND_VOLUME;
    const startConversationAudio = new Audio(START_CONVERSATION_SOUND_URL);
    startConversationAudio.volume = START_SOUND_VOLUME;
    const BACKGROUND_TRACK_URL = "https://github.com/foamson/test1/raw/refs/heads/main/%5Bslowed%20family%5D%20Ezekiel%20-%20Help%20Urself%20(slowed+reverb).mp3";
    const backgroundAudio = new Audio(BACKGROUND_TRACK_URL);
backgroundAudio.dataset.custom = 'true'; // protect from play() patch
backgroundAudio.loop = true;
    backgroundAudio.volume = 0;
    function playBackgroundMusic() {
        if (!isConversationActive) {
            backgroundAudio.play().catch(err => console.warn("Не удалось включить фон:", err));
        }
    }
    const blockConnectSound = () => {
        const observer = new MutationObserver((mutations) => {
            mutations.forEach((mutation) => {
                if (mutation.addedNodes.length || mutation.removedNodes.length) {
                    const audioElements = document.querySelectorAll('audio');
                    audioElements.forEach(audio => {
                        if (audio.src.includes('connect.mp3') && !audio.dataset.custom) {
                            audio.src = '';
                            audio.muted = true;
                            audio.pause();
                            audio.removeAttribute('preload');
                            audio.setAttribute('data-blocked', 'true');
                            console.log('Звук connect.mp3 заблокирован');
                        }
                    });
                }
            });
        });
        observer.observe(document.body, { childList: true, subtree: true });
    };
    blockConnectSound();
    const originalPlay = HTMLAudioElement.prototype.play;
    HTMLAudioElement.prototype.play = function() {
        if (this.src.includes('connect.mp3') && !this.dataset.custom) {
            console.log('Попытка воспроизведения connect.mp3 заблокирована');
            return Promise.resolve();
        }
        return originalPlay.apply(this, arguments);
    };
    function loadSetting(key, defaultValue, transform = JSON.parse) {
        const value = localStorage.getItem(key);
        return value !== null ? transform(value) : defaultValue;
    }
    function saveSetting(key, value) {
        localStorage.setItem(key, JSON.stringify(value));
    }
    function applyTheme(themeName) {
        if (currentThemeLink) {
            currentThemeLink.remove();
            currentThemeLink = null;
        }
        const loadingIndicator = document.querySelector('#settings-container select + span + span');
        if (loadingIndicator) loadingIndicator.style.display = 'block';
        if (themeName !== 'Original' && THEMES[themeName]) {
            const styleElement = document.createElement('style');
            styleElement.id = 'custom-theme-style';
            fetch(THEMES[themeName])
                .then(response => {
                    if (!response.ok) throw new Error('Ошибка загрузки CSS');
                    return response.text();
                })
                .then(css => {
                    styleElement.textContent = css;
                    document.head.appendChild(styleElement);
                    currentThemeLink = styleElement;
                    if (loadingIndicator) loadingIndicator.style.display = 'none';
                })
                .catch(error => {
                    console.error('Ошибка при загрузке темы:', error);
                    if (loadingIndicator) loadingIndicator.style.display = 'none';
                });
        } else if (themeName === 'Original') {
            const existingStyles = document.querySelectorAll('style[id="custom-theme-style"]');
            existingStyles.forEach(style => style.remove());
            currentThemeLink = null;
            if (loadingIndicator) loadingIndicator.style.display = 'none';
        }
        settings.selectedTheme = themeName;
        saveSetting('selectedTheme', themeName);
    }
function createGamesSection(){
    const wrapper = document.createElement('div');
    wrapper.style.marginTop = '20px';
    const header = document.createElement('div');
    header.textContent = '🎮 Games ▼';
    header.style.color = '#d9d9d9';
    header.style.textAlign = 'center';
    header.style.fontWeight = 'bold';
    header.style.cursor = 'pointer';
    header.style.padding = '6px';
    header.style.borderRadius = '8px';
    header.style.background = 'rgba(35, 35, 35, 0.6)';
    header.style.backdropFilter = 'blur(12px) saturate(140%)';
    header.style.boxShadow = '0 2px 6px rgba(0,0,0,0.4)';
    const content = document.createElement('div');
    content.style.display = 'none';
    content.style.marginTop = '10px';
    function makeBtn(text, onclick){
        const btn = document.createElement('button');
        btn.textContent = text;
        btn.style.width='100%';
        btn.style.marginTop='8px';
        btn.style.padding='8px';
        btn.style.borderRadius='10px';
        btn.style.background='linear-gradient(135deg,#333,#8f94fb)';
        btn.style.color='#fff';
        btn.style.border='none';
        btn.style.cursor='pointer';
        btn.style.boxShadow='0 4px 12px rgba(78,84,200,.4)';
        btn.onclick = onclick;
        btn.addEventListener('mouseenter', ()=>{ btn.style.transform='translateY(-1px)'; btn.style.boxShadow='0 6px 16px rgba(78,84,200,.6)'; });
        btn.addEventListener('mouseleave', ()=>{ btn.style.transform='translateY(0)'; btn.style.boxShadow='0 4px 12px rgba(78,84,200,.4)'; });
        return btn;
    }
    content.appendChild(makeBtn('🐍 Snake', openSnakeGame));
    content.appendChild(makeBtn('🏓 Pong', openPongGame));
    content.appendChild(makeBtn('🎮 Тетрис', openTetrisGame));
    header.addEventListener('click', ()=>{
        const isHidden = content.style.display === 'none';
        content.style.display = isHidden ? 'block' : 'none';
        header.textContent = isHidden ? '🎮 Игры ▲' : '🎮 Игры ▼';
    });
    wrapper.appendChild(header);
    wrapper.appendChild(content);
    return wrapper;
}
function createThemeSelector() {
        const themeContainer = document.createElement('div');
        themeContainer.style.marginTop = '20px';
        const themeLabel = document.createElement('span');
        themeLabel.textContent = 'Themes';
        themeLabel.style.fontSize = '14px';
        themeLabel.style.color = '#fff';
        themeLabel.style.fontWeight = 'bold';
        themeLabel.style.textShadow = '0 0 3px rgba(255,255,255,0.5)';
        themeLabel.style.display = 'block';
        themeLabel.style.marginBottom = '8px';
        const selectWrapper = document.createElement('div');
        selectWrapper.style.position = 'relative';
        selectWrapper.style.width = '100%';
        const select = document.createElement('select');
        select.style.width = '100%';
        select.style.padding = '8px 25px 8px 10px';
        select.style.background = '#212126';
        select.style.color = '#fff';
        select.style.border = '1px solid #212126';
        select.style.borderRadius = '8px';
        select.style.fontSize = '14px';
        select.style.cursor = 'pointer';
        select.style.appearance = 'none';
        select.style.outline = 'none';
        select.style.transition = 'border-color 0.3s ease';
        for (const themeName in THEMES) {
            const option = document.createElement('option');
            option.value = themeName;
            option.textContent = themeName;
            if (themeName === settings.selectedTheme) {
                option.selected = true;
            }
            select.appendChild(option);
        }
        const arrow = document.createElement('span');
        arrow.textContent = '▼';
        arrow.style.position = 'absolute';
        arrow.style.right = '10px';
        arrow.style.top = '50%';
        arrow.style.transform = 'translateY(-50%)';
        arrow.style.color = '#eae6e6';
        arrow.style.pointerEvents = 'none';
        selectWrapper.appendChild(select);
        selectWrapper.appendChild(arrow);
        themeContainer.appendChild(themeLabel);
        themeContainer.appendChild(selectWrapper);
        select.addEventListener('change', (e) => {
            const selectedTheme = e.target.value;
            applyTheme(selectedTheme);
        });
        select.addEventListener('mouseover', () => {
            select.style.borderColor = '#212126';
        });
        select.addEventListener('mouseout', () => {
            select.style.borderColor = '#212126';
        });
        return themeContainer;
    }
    const pitchShiftWorkletCode = `
        class PitchShiftProcessor extends AudioWorkletProcessor {
            constructor() {
                super();
                this.bufferSize = 4096;
                this.buffer = new Float32Array(this.bufferSize);
                this.writeIndex = 0;
                this.readIndex = 0;
                this.pitchFactor = 1.0;
                this.port.onmessage = (event) => {
                    this.pitchFactor = event.data;
                };
            }
            process(inputs, outputs, parameters) {
                const input = inputs[0][0];
                const output = outputs[0][0];
                if (!input || !output) return true;
                for (let i = 0; i < input.length; i++) {
                    this.buffer[this.writeIndex] = input[i];
                    this.writeIndex = (this.writeIndex + 1) % this.bufferSize;
                }
                for (let i = 0; i < output.length; i++) {
                    const intIndex = Math.floor(this.readIndex);
                    const frac = this.readIndex - intIndex;
                    const sample1 = this.buffer[intIndex % this.bufferSize];
                    const sample2 = this.buffer[(intIndex + 1) % this.bufferSize];
                    output[i] = sample1 + (sample2 - sample1) * frac;
                    this.readIndex = (this.readIndex + this.pitchFactor) % this.bufferSize;
                }
                return true;
            }
        }
        registerProcessor('pitch-shift-processor', PitchShiftProcessor);
    `;
    function checkAndClickButton() {
        if (!isAutoModeEnabled) return;
        const button = document.querySelector('button.btn.btn-lg.go-scan-button');
        if (button) {
            button.click();
        }
    }
    async function skipConversation(source = 'button') {
        const stopBtn = document.querySelector(
            'button.btn.btn-lg.stop-talk-button, button.stop-talk-button, .stop-talk-button'
        );
        if (stopBtn) {
            stopBtn.click();
            const t0 = Date.now();
            while (Date.now() - t0 < 3000) {
                const confirm = document.querySelector(
                    'button.swal2-confirm.swal2-styled, .swal2-actions .swal2-confirm'
                );
                if (confirm) {
                    confirm.click();
                    console.log('[Skip] подтверждение нажато');
                    return;
                }
                await new Promise(r => setTimeout(r, 100));
            }
            console.log('[Skip] кнопка Stop нажата, но подтверждения не было');
            return;
        }
        const altBtn = Array.from(document.querySelectorAll('button')).find(b =>
            /скип|пропустить|следующий|skip|next/i.test((b.textContent || '').trim())
        );
        if (altBtn) {
            altBtn.click();
            console.log('[Skip] fallback-сценарий, нажата кнопка по тексту');
            return;
        }
        console.warn('[Skip] кнопки не найдены');
    }
    window.skipConversation = skipConversation;
    window.AnxForceSkip = () => skipConversation('manual');
    document.addEventListener('AN_triggerSkip', () => skipConversation('event'));
    document.addEventListener('ANX_triggerSkip', () => skipConversation('event'));
    function playNotificationOnEnd() {
    try { endConversationAudio.play(); } catch (err) { console.warn("Не удалось проиграть END:", err); }
    isConversationActive = false;
}
    function playNotificationOnStart() {
    startConversationAudio.dataset.custom = 'true';
    try { startConversationAudio.play(); } catch (err) { console.warn("Не удалось проиграть START:", err); }
    isConversationActive = true;
}
    function updateSliderStyles(enable) {
        const slider = document.querySelector('.slider');
        const sliderCircle = document.querySelector('.slider-circle');
        if (slider) slider.style.background = enable ? '#a8a8a8' : '#555';
        if (sliderCircle) sliderCircle.style.left = enable ? '40px' : '4px';
    }
    function applyCustomStyles(enable) {
        const styleId = 'custom-slider-styles';
        let styleElement = document.getElementById(styleId);
        if (!styleElement) {
            styleElement = document.createElement('style');
            styleElement.id = styleId;
            document.head.appendChild(styleElement);
        }
        styleElement.textContent = `
            .slider { background: rgba(35, 35, 35, 0.6);
      backdrop-filter: blur(0px) saturate(140%); transition: background 0.4s !important; }
            .slider-circle { left: ${enable ? '40px' : '4px'} !important; }
        `;
    }
    function toggleAutoMode(enable) {
        isAutoModeEnabled = enable;
        const toggleInput = document.querySelector('input[type="checkbox"]');
        const toggleLabel = document.querySelector('span.toggle-label');
        if (toggleInput) toggleInput.checked = enable;
        if (toggleLabel) {
            toggleLabel.textContent = `Auto Mode ${enable ? 'ON' : 'OFF'}`;
            toggleLabel.style.color = enable ? '#a8a8a8' : '#ff4d4d';
            toggleLabel.style.textShadow = `0 0 5px ${enable ? '#a8a8a8' : '#ff4d4d'}`;
        }
        updateSliderStyles(enable);
        applyCustomStyles(enable);
    }
    async function getMicStream() {
        try {
            micStream = await navigator.mediaDevices.getUserMedia({
                audio: {
                    autoGainControl: settings.autoGainControl,
                    noiseSuppression: settings.noiseSuppression,
                    echoCancellation: settings.echoCancellation
                }
            });
            return micStream;
        } catch (e) {
            console.error('Ошибка получения микрофона:', e);
            return null;
        }
    }
    function enableSelfListening(stream) {
        if (!stream || !stream.getAudioTracks().length) return;
        if (audioContext) audioContext.close();
        audioContext = new AudioContext();
        const source = audioContext.createMediaStreamSource(stream);
        gainNode = audioContext.createGain();
        gainNode.gain.value = settings.gainValue;
        if (settings.voicePitch && settings.pitchLevel > 0) {
            pitchNode = audioContext.createBiquadFilter();
            pitchNode.type = 'lowshelf';
            pitchNode.frequency.value = 300;
            pitchNode.gain.value = 10;
            source.connect(pitchNode);
            pitchNode.connect(gainNode);
        } else {
            source.connect(gainNode);
        }
        gainNode.connect(audioContext.destination);
    }
    async function createPitchShiftedStream(stream) {
        if (pitchAudioContext) pitchAudioContext.close();
        pitchAudioContext = new AudioContext();
        pitchSource = pitchAudioContext.createMediaStreamSource(stream);
        const outputNode = pitchAudioContext.createGain();
        if (settings.voicePitch && settings.pitchLevel > 0) {
            const blob = new Blob([pitchShiftWorkletCode], { type: 'application/javascript' });
            const url = URL.createObjectURL(blob);
            await pitchAudioContext.audioWorklet.addModule(url);
            pitchWorkletNode = new AudioWorkletNode(pitchAudioContext, 'pitch-shift-processor');
            const pitchShiftFactor = Math.pow(2, settings.pitchLevel);
            pitchWorkletNode.port.postMessage(pitchShiftFactor);
            pitchNode = pitchAudioContext.createBiquadFilter();
            pitchNode.type = 'lowshelf';
            pitchNode.frequency.value = 300;
            pitchNode.gain.value = 10;
            pitchSource.connect(pitchWorkletNode);
            pitchWorkletNode.connect(pitchNode);
            pitchNode.connect(outputNode);
        } else {
            pitchSource.connect(outputNode);
        }
        const destination = pitchAudioContext.createMediaStreamDestination();
        outputNode.connect(destination);
        return destination.stream;
    }
    function updatePitchEffect(enable) {
        settings.voicePitch = enable;
        if (globalStream) {
            createPitchShiftedStream(micStream || globalStream).then(newStream => {
                globalStream.getAudioTracks().forEach(track => track.stop());
                globalStream = newStream;
                if (settings.enableLoopback) enableSelfListening(newStream);
            });
        }
    }
    function updatePitchLevel(value) {
        settings.pitchLevel = value;
        localStorage.setItem('pitchLevel', value);
        if (pitchWorkletNode) {
            const pitchShiftFactor = Math.pow(2, settings.pitchLevel);
            pitchWorkletNode.port.postMessage(pitchShiftFactor);
        } else if (globalStream) {
            createPitchShiftedStream(micStream || globalStream).then(newStream => {
                globalStream.getAudioTracks().forEach(track => track.stop());
                globalStream = newStream;
                if (settings.enableLoopback) enableSelfListening(newStream);
            });
        }
    }
    function setupAutoVolume(stream) {
        if (!settings.autoVolume || !stream) return;
        if (remoteAudioContext) remoteAudioContext.close();
        if (volumeCheckIntervalId) clearInterval(volumeCheckIntervalId);
        remoteAudioContext = new AudioContext();
        const source = remoteAudioContext.createMediaStreamSource(stream);
        volumeAnalyser = remoteAudioContext.createAnalyser();
        volumeAnalyser.fftSize = 256;
        source.connect(volumeAnalyser);
        const bufferLength = volumeAnalyser.frequencyBinCount;
        const dataArray = new Uint8Array(bufferLength);
        const audioElement = document.querySelector('audio#audioStream');
        volumeHistory = [];
        lastAdjustedVolume = TARGET_VOLUME;
        function adjustVolume() {
            if (!settings.autoVolume || !volumeAnalyser || !audioElement) return;
            volumeAnalyser.getByteTimeDomainData(dataArray);
            let sum = 0;
            for (let i = 0; i < bufferLength; i++) {
                const value = (dataArray[i] - 128) / 128;
                sum += value * value;
            }
            const rms = Math.sqrt(sum / bufferLength);
            const volumeLevel = Math.min(1, rms * 10) * 100;
            volumeHistory.push(volumeLevel);
            if (volumeHistory.length > HISTORY_SIZE) volumeHistory.shift();
            const avgVolume = volumeHistory.reduce((a, b) => a + b, 0) / volumeHistory.length;
            const volumeSlider = document.querySelector('.volume_slider input.slider-input');
            if (!volumeSlider) return;
            let targetValue;
            const currentTime = Date.now();
            if (avgVolume > TARGET_VOLUME + 20) {
                targetValue = Math.max(MIN_VOLUME, TARGET_VOLUME - (avgVolume - TARGET_VOLUME));
                lastLoudTime = currentTime;
                lastAdjustedVolume = targetValue;
            } else if (currentTime - lastLoudTime < HOLD_DURATION || avgVolume < SILENCE_THRESHOLD) {
                targetValue = lastAdjustedVolume;
            } else if (avgVolume < TARGET_VOLUME - 20) {
                targetValue = Math.min(MAX_VOLUME, lastAdjustedVolume + (TARGET_VOLUME - avgVolume) / 2);
                lastAdjustedVolume = targetValue;
            } else {
                targetValue = lastAdjustedVolume;
            }
            const startValue = parseInt(volumeSlider.value) || TARGET_VOLUME;
            if (Math.abs(startValue - targetValue) > 5) {
                smoothTransition(volumeSlider, startValue, targetValue, audioElement);
            }
        }
        function smoothTransition(slider, startValue, targetValue, audio) {
            const startTime = performance.now();
            function step(currentTime) {
                const elapsed = currentTime - startTime;
                const progress = Math.min(elapsed / TRANSITION_DURATION, 1);
                const newValue = startValue + (targetValue - startValue) * progress;
                slider.value = newValue;
                slider.dispatchEvent(new Event('input', { bubbles: true }));
                slider.dispatchEvent(new Event('change', { bubbles: true }));
                updateSliderVisuals(newValue);
                audio.volume = newValue / 100;
                if (progress < 1) requestAnimationFrame(step);
            }
            requestAnimationFrame(step);
        }
        function updateSliderVisuals(value) {
            const sliderDot = document.querySelector('.slider-dot');
            const sliderProcess = document.querySelector('.slider-process');
            const tooltip = document.querySelector('.slider-tooltip');
            if (sliderDot && sliderProcess && tooltip) {
                const maxTranslate = 48;
                const translateX = (value / 100) * maxTranslate;
                sliderDot.style.transform = `translateX(${translateX}px)`;
                sliderProcess.style.width = `${translateX + 4}px`;
                tooltip.textContent = Math.round(value);
            }
        }
        volumeCheckIntervalId = setInterval(adjustVolume, VOLUME_CHECK_INTERVAL);
    }
    async function initSpeechRecognition() {
        if (!('webkitSpeechRecognition' in window)) return;
        if (!micStream) await getMicStream();
        recognition = new webkitSpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = false;
        recognition.lang = 'ru-RU';
        recognition.onresult = (event) => {
            if (!isVoiceControlEnabled) return;
            const transcript = event.results[event.results.length - 1][0].transcript.trim().toLowerCase();
            if (VOICE_COMMANDS.skip.some(cmd => transcript.includes(cmd))) {
                skipConversation();
            } else if (VOICE_COMMANDS.stop.some(cmd => transcript.includes(cmd))) {
                toggleAutoMode(false);
                skipConversation();
            } else if (VOICE_COMMANDS.start.some(cmd => transcript.includes(cmd))) {
                toggleAutoMode(true);
                checkAndClickButton();
            }
        };
        recognition.onerror = (event) => {
            if (event.error !== 'aborted' && isVoiceControlEnabled) setTimeout(() => recognition.start(), 100);
        };
        recognition.onend = () => {
            if (isVoiceControlEnabled) setTimeout(() => recognition.start(), 100);
        };
        if (settings.voiceControl) {
            isVoiceControlEnabled = true;
            recognition.start();
            if (voiceHintElement) voiceHintElement.style.display = 'inline-block';
            setInterval(() => {
                if (isVoiceControlEnabled) {
                    recognition.stop();
                    setTimeout(() => recognition.start(), 200);
                }
            }, 10000);
        }
    }
    function toggleMic() {
        isMicMuted = !isMicMuted;
        if (globalStream) {
            globalStream.getAudioTracks().forEach(track => {
                track.enabled = !isMicMuted;
            });
        }
        updateButtonStyles();
    }
    function toggleHeadphones() {
        isHeadphonesMuted = !isHeadphonesMuted;
        const audio = document.querySelector('audio#audioStream');
        if (audio) {
            audio.muted = isHeadphonesMuted;
        }
        if (isHeadphonesMuted && !isMicMuted) {
            toggleMic(); // Выключение наушников мутит микрофон
        }
        updateButtonStyles();
    }
    function updateButtonStyles() {
        const micButton = document.querySelector('#mic-toggle');
        const headphoneButton = document.querySelector('#headphone-toggle');
        if (micButton) {
            const micState = globalStream && globalStream.getAudioTracks().length > 0 ? !globalStream.getAudioTracks()[0].enabled : isMicMuted;
            isMicMuted = micState;
            micButton.style.background = isMicMuted ? '#ff4d4d' : '#8e92e9';
            micButton.style.textDecoration = isMicMuted ? 'line-through' : 'none';
            micButton.style.boxShadow = `0 0 10px ${isMicMuted ? '#ff4d4d' : '#8e92e9'}`;
        }
        if (headphoneButton) {
            headphoneButton.style.background = isHeadphonesMuted ? '#ff4d4d' : '#8e92e9';
            headphoneButton.style.textDecoration = isHeadphonesMuted ? 'line-through' : 'none';
            headphoneButton.style.boxShadow = `0 0 10px ${isHeadphonesMuted ? '#ff4d4d' : '#8e92e9'}`;
        }
    }
    function createVoiceHints() {
        const wrapper = document.createElement('div');
        wrapper.className = 'voice-hint-wrapper';
        wrapper.style.cssText = `margin-left: 0px; margin-right: 8px; display: ${isVoiceControlEnabled ? 'inline-block' : 'none'};`;
        const trigger = document.createElement('button');
        trigger.textContent = '❓';
        trigger.style.cssText = `
            font-size: 12px;
            cursor: help;
            padding: 4px 6px;
            border-radius: 50%;
            border: none;
            background: linear-gradient(135deg,#444,#ff4d4d);
            color: #fff;
            font-weight: bold;
            width: 24px;
            height: 24px;
            line-height: 16px;
            text-align: center;
            box-shadow: 0 3px 8px rgba(255,77,77,.4);
            transition: all 0.2s ease;
            animation: pulseHelp 2s infinite;
        `;
        const styleTag = document.createElement('style');
        styleTag.textContent = `
            @keyframes pulseHelp {
                0% { transform: scale(1); }
                50% { transform: scale(1.08); }
                100% { transform: scale(1); }
            }
        `;
        document.head.appendChild(styleTag);
        trigger.addEventListener('mouseenter', () => {
            trigger.style.transform = 'scale(1.2)';
            trigger.style.boxShadow = '0 5px 12px rgba(255,77,77,.6)';
        });
        trigger.addEventListener('mouseleave', () => {
            trigger.style.transform = 'scale(1.0)';
            trigger.style.boxShadow = '0 3px 8px rgba(255,77,77,.4)';
        });
        const content = document.createElement('div');
        content.style.cssText = `
            position: absolute;
            background: rgba(43, 43, 43, 0.95);
            color: #f0f0f0;
            padding: 8px;
            border-radius: 6px;
            box-shadow: 0 2px 8px rgba(0, 0, 0, 0.5);
            font-size: 11px;
            display: none;
            transform: translateY(5px);
            opacity: 0;
            transition: all 0.3s ease;
            z-index: 1000;
            white-space: nowrap;
        `;
        content.innerHTML = `<b>Голосовые команды:</b><br><b>пропустить:</b> ${VOICE_COMMANDS.skip.join('/')}<br><b>начать:</b> ${VOICE_COMMANDS.start.join('/')}<br><b>остановить:</b> ${VOICE_COMMANDS.stop.join('/')}`;
        wrapper.appendChild(trigger);
        wrapper.appendChild(content);
        trigger.addEventListener('mouseenter', () => {
            content.style.display = 'block';
            setTimeout(() => { content.style.opacity = '1'; content.style.transform = 'translateY(0)'; }, 10);
        });
        trigger.addEventListener('mouseleave', () => {
            content.style.opacity = '0';
            content.style.transform = 'translateY(5px)';
            setTimeout(() => content.style.display = 'none', 300);
        });
        voiceHintElement = wrapper;
        return wrapper;
    }
    function createConversationCounter() {
        const counterDiv = document.createElement('div');
        counterDiv.id = 'conversation-counter';
        counterDiv.style.cssText = `
            margin-bottom: 15px;
            text-align: center;
            position: relative;
        `;
        const counterSpan = document.createElement('span');
        counterSpan.style.cssText = `
            color: #2b2b2b;
            font-size: 16px;
            font-weight: bold;
            text-shadow: 0 0 5px #2b2b2b, 0 0 10px #2b2b2b;
            padding: 5px 10px;
            background: rgba(43, 43, 43, 0.6);
      backdrop-filter: blur(0px) saturate(140%);
            border-radius: 8px;
            cursor: default;
            display: inline-block;
        `;
        const tooltip = document.createElement('div');
        tooltip.style.cssText = `
            position: absolute;
            top: calc(100% + 5px);
            left: 50%;
            transform: translateX(-50%);
            background: rgba(43, 43, 43, 0.6);
      backdrop-filter: blur(0px) saturate(140%);
            color: #fff;
            padding: 10px;
            border-radius: 6px;
            box-shadow: 0 2px 10px rgba(0, 0, 0, 0.4);
            font-size: 12px;
            display: none;
            opacity: 0;
            transition: opacity 0.3s ease;
            z-index: 1000;
            white-space: nowrap;
        `;
        counterDiv.appendChild(counterSpan);
        counterDiv.appendChild(tooltip);
        counterSpan.addEventListener('mouseenter', () => {
            tooltip.style.display = 'block';
            setTimeout(() => {
                tooltip.style.opacity = '1';
            }, 10);
        });
        counterSpan.addEventListener('mouseleave', () => {
            tooltip.style.opacity = '0';
            setTimeout(() => {
                tooltip.style.display = 'none';
            }, 300);
        });
        return counterDiv;
    }
const AN_KEY_STORAGE = 'AN_skipHotkeyObj';
const AN_LEGACY_KEY  = 'skipHotkey';
const AN_STAT_KEY    = 'AN_stats_42';
function AN_normKey(k){ return !k ? '' : (k.length===1 ? k.toLowerCase() : k); }
function AN_composeLabel(hk){
  const p=[]; if(hk.ctrl)p.push('Ctrl'); if(hk.alt)p.push('Alt'); if(hk.shift)p.push('Shift'); if(hk.meta)p.push('Meta');
  p.push((hk.key||'F2').toUpperCase()); return p.join('+');
}
function AN_loadHotkey(){
  try{ const o = JSON.parse(localStorage.getItem(AN_KEY_STORAGE)||'null'); if(o && o.key) return o; }catch(e){}
  const legacy = localStorage.getItem(AN_LEGACY_KEY)||'F2';
  return { key: legacy, ctrl:false, alt:false, shift:false, meta:false };
}
function AN_saveHotkey(hk){
  localStorage.setItem(AN_KEY_STORAGE, JSON.stringify(hk));
  localStorage.setItem(AN_LEGACY_KEY, hk.key);
}
function AN_matchHotkey(hk, ev){
  if(!!hk.ctrl!==!!ev.ctrlKey) return false;
  if(!!hk.alt!==!!ev.altKey) return false;
  if(!!hk.shift!==!!ev.shiftKey) return false;
  if(!!hk.meta!==!!ev.metaKey) return false;
  return AN_normKey(ev.key)===AN_normKey(hk.key);
}
function AN_loadStats(){ try{return JSON.parse(localStorage.getItem(AN_STAT_KEY)||'{}')}catch(e){return{}} }
function AN_saveStats(s){ localStorage.setItem(AN_STAT_KEY, JSON.stringify(s)); }
let AN_stats = AN_loadStats();
AN_stats.skips ??= 0;
AN_stats.starts ??= 0;
AN_stats.totalTime ??= 0;
AN_stats.maxDuration ??= 0;
AN_stats.sessions ??= 0;
AN_stats.sumDurations ??= 0;
let AN_currentStart = null;
function AN_formatTime(sec){ sec=sec|0; if(!sec) return '0с'; const m=(sec/60|0), s=sec%60; return m?`${m}м ${s}с`:`${s}с`; }
function AN_onStart(){ AN_stats.starts++; AN_currentStart = Date.now(); AN_saveStats(AN_stats); AN_updateStatsUI?.(); }
function AN_onSkip(){ AN_stats.skips++; if(AN_currentStart){ const d=((Date.now()-AN_currentStart)/1000|0); AN_stats.sessions++; AN_stats.sumDurations+=d; AN_stats.totalTime+=d; if(d>AN_stats.maxDuration) AN_stats.maxDuration=d; AN_currentStart=null; } AN_saveStats(AN_stats); AN_updateStatsUI?.(); }
function AN_avg(){ return AN_stats.sessions? (AN_stats.sumDurations/AN_stats.sessions|0) : 0; }
function AN_registerHotkey(){
  if(window.__AN_hotkeyRegistered) return;
  window.__AN_hotkeyRegistered = true;
  const handler = (ev)=>{
    const hk = AN_loadHotkey();
    if(AN_matchHotkey(hk, ev) && !ev.repeat){
      try{ ev.preventDefault(); }catch(e){}
      if (typeof window.skipConversation==='function') { try{ window.skipConversation(); }catch(e){} }
      document.dispatchEvent(new CustomEvent('AN_triggerSkip'));
    }
  };
  window.addEventListener('keydown', handler, true);
  document.addEventListener('keydown', handler, true);
}
(function(){
  const _tryWrap = () => {
    try{
      if(!window.__AN_wrapped){
        if(typeof window.startConversation==='function'){
          const _origStart = window.startConversation;
          window.startConversation = function(...args){ try{ AN_onStart(); }catch(e){} return _origStart.apply(this,args); };
        }
        if(typeof window.skipConversation==='function'){
          const _origSkip = window.skipConversation;
          window.skipConversation = function(...args){ try{ AN_onSkip(); }catch(e){} return _origSkip.apply(this,args); };
        }
        window.__AN_wrapped = true;
      }
    }catch(e){}
  };
  _tryWrap();
  window.addEventListener('load', _tryWrap, {once:false});
  document.addEventListener('DOMContentLoaded', _tryWrap, {once:false});
  setTimeout(_tryWrap, 1500);
})();
function createSettingsUI() {
        const container = document.createElement('div');
        container.id = 'settings-container';
        container.style.position = 'fixed';
        container.style.top = '20px';
        container.style.right = '20px';
        container.style.zIndex = '9999';
        container.style.background = 'linear-gradient(135deg, #262626, #1f1f1f)';
        container.style.padding = '20px';
        container.style.borderRadius = '15px';
        container.style.boxShadow = '0 5px 20px rgba(0, 0, 0, 0.7)';
        container.style.border = '2px solid #d9d9d9';
        container.style.width = '250px';
        container.style.color = '#fff';
        container.style.fontFamily = "'Segoe UI', Arial, sans-serif";
        container.style.transition = 'transform 0.3s ease';
        const header = document.createElement('h3');
        header.textContent = 'Settings';
        header.style.margin = '0 0 15px';
        header.style.fontSize = '20px';
        header.style.color = '#d9d9d9';
        header.style.textAlign = 'center';
        header.style.textTransform = 'uppercase';
        header.style.letterSpacing = '2px';
        container.appendChild(header);
        container.appendChild(createConversationCounter());
        const audioControls = document.createElement('div');
        audioControls.style.display = 'flex';
        audioControls.style.gap = '10px';
        audioControls.style.marginBottom = '20px';
        audioControls.style.justifyContent = 'center';
        const micButton = document.createElement('button');
        micButton.id = 'mic-toggle';
        micButton.innerHTML = '🎤';
        micButton.style.width = '40px';
        micButton.style.height = '40px';
        micButton.style.borderRadius = '50%';
        micButton.style.background = '#a8a8a8';
        micButton.style.border = 'none';
        micButton.style.cursor = 'pointer';
        micButton.style.fontSize = '20px';
        micButton.style.display = 'flex';
        micButton.style.alignItems = 'center';
        micButton.style.justifyContent = 'center';
        micButton.style.boxShadow = '0 0 10px #a8a8a8';
        micButton.style.transition = 'all 0.3s ease';
        micButton.addEventListener('click', toggleMic);
        const headphoneButton = document.createElement('button');
        headphoneButton.id = 'headphone-toggle';
        headphoneButton.innerHTML = '🎧';
        headphoneButton.style.width = '40px';
        headphoneButton.style.height = '40px';
        headphoneButton.style.borderRadius = '50%';
        headphoneButton.style.background = '#a8a8a8';
        headphoneButton.style.border = 'none';
        headphoneButton.style.cursor = 'pointer';
        headphoneButton.style.fontSize = '20px';
        headphoneButton.style.display = 'flex';
        headphoneButton.style.alignItems = 'center';
        headphoneButton.style.justifyContent = 'center';
        headphoneButton.style.boxShadow = '0 0 10px #a8a8a8';
        headphoneButton.style.transition = 'all 0.3s ease';
        headphoneButton.addEventListener('click', toggleHeadphones);
        audioControls.appendChild(micButton);
        audioControls.appendChild(headphoneButton);
        container.appendChild(audioControls);
        const toggleWrapper = document.createElement('div');
        toggleWrapper.style.display = 'flex';
        toggleWrapper.style.alignItems = 'center';
        toggleWrapper.style.gap = '15px';
        toggleWrapper.style.marginBottom = '20px';
        const label = document.createElement('label');
        label.style.position = 'relative';
        label.style.display = 'inline-block';
        label.style.width = '70px';
        label.style.height = '34px';
        const toggleInput = document.createElement('input');
        toggleInput.type = 'checkbox';
        toggleInput.style.display = 'none';
        toggleInput.checked = isAutoModeEnabled;
        const slider = document.createElement('span');
        slider.className = 'slider';
        slider.style.position = 'absolute';
        slider.style.cursor = 'pointer';
        slider.style.top = '0';
        slider.style.left = '0';
        slider.style.right = '0';
        slider.style.bottom = '0';
        slider.style.background = isAutoModeEnabled ? '#a8a8a8' : '#555';
        slider.style.transition = 'background 0.4s';
        slider.style.borderRadius = '34px';
        slider.style.boxShadow = 'inset 0 2px 5px rgba(0,0,0,0.5)';
        const sliderCircle = document.createElement('span');
        sliderCircle.className = 'slider-circle';
        sliderCircle.style.position = 'absolute';
        sliderCircle.style.height = '26px';
        sliderCircle.style.width = '26px';
        sliderCircle.style.left = isAutoModeEnabled ? '40px' : '4px';
        sliderCircle.style.bottom = '4px';
        sliderCircle.style.background = '#fff';
        sliderCircle.style.transition = 'left 0.4s';
        sliderCircle.style.borderRadius = '50%';
        sliderCircle.style.boxShadow = '0 2px 5px rgba(0,0,0,0.3)';
        slider.appendChild(sliderCircle);
        label.appendChild(toggleInput);
        label.appendChild(slider);
        const toggleLabel = document.createElement('span');
        toggleLabel.className = 'toggle-label';
        toggleLabel.textContent = `Auto Mode ${isAutoModeEnabled ? 'ON' : 'OFF'}`;
        toggleLabel.style.color = isAutoModeEnabled ? '#a8a8a8' : '#ff4d4d';
        toggleLabel.style.fontSize = '16px';
        toggleLabel.style.fontWeight = 'bold';
        toggleLabel.style.textShadow = `0 0 5px ${isAutoModeEnabled ? '#a8a8a8' : '#ff4d4d'}`;
        toggleWrapper.appendChild(label);
        toggleWrapper.appendChild(toggleLabel);
        container.appendChild(toggleWrapper);
        const audioSettings = document.createElement('div');
        audioSettings.style.display = 'flex';
        audioSettings.style.flexDirection = 'column';
        audioSettings.style.gap = '15px';
        function createToggle(labelText, key) {
            const div = document.createElement('div');
            const toggleDiv = document.createElement('div');
            toggleDiv.style.display = 'flex';
            toggleDiv.style.alignItems = 'center';
            toggleDiv.style.gap = '10px';
            const checkbox = document.createElement('input');
            checkbox.type = 'checkbox';
            checkbox.style.appearance = 'none';
            checkbox.style.width = '20px';
            checkbox.style.height = '20px';
            checkbox.style.background = settings[key] ? '#a8a8a8' : '#555';
            checkbox.style.borderRadius = '5px';
            checkbox.style.cursor = 'pointer';
            checkbox.style.transition = 'background 0.3s';
            checkbox.style.boxShadow = 'inset 0 2px 5px rgba(0,0,0,0.5)';
            checkbox.checked = settings[key];
            const labelSpan = document.createElement('span');
            labelSpan.textContent = labelText;
            labelSpan.style.fontSize = '14px';
            labelSpan.style.color = '#fff';
            labelSpan.style.fontWeight = 'bold';
            labelSpan.style.textShadow = '0 0 3px rgba(255,255,255,0.5)';
            toggleDiv.appendChild(checkbox);
            toggleDiv.appendChild(labelSpan);
            div.appendChild(toggleDiv);
            let volumeContainer = null;
            let pitchContainer = null;
            if (key === 'enableLoopback') {
                volumeContainer = document.createElement('div');
                volumeContainer.style.display = settings.enableLoopback ? 'block' : 'none';
                volumeContainer.style.marginTop = '10px';
                const volumeLabel = document.createElement('span');
                volumeLabel.textContent = `Громкость самопрослушивания: ${settings.gainValue.toFixed(1)}`;
                volumeLabel.style.fontSize = '14px';
                volumeLabel.style.color = '#fff';
                volumeLabel.style.fontWeight = 'bold';
                volumeLabel.style.textShadow = '0 0 3px rgba(255,255,255,0.5)';
                const volumeSlider = document.createElement('input');
                volumeSlider.type = 'range';
                volumeSlider.min = '0.1';
                volumeSlider.max = '3.0';
                volumeSlider.step = '0.1';
                volumeSlider.value = settings.gainValue;
                volumeSlider.style.width = '100%';
                volumeSlider.style.height = '8px';
                volumeSlider.style.background = `linear-gradient(to right, #d9d9d9 ${((settings.gainValue - 0.1) / 2.9) * 100}%, #555 0%)`;
                volumeSlider.style.borderRadius = '5px';
                volumeSlider.style.outline = 'none';
                volumeSlider.style.cursor = 'pointer';
                volumeSlider.style.appearance = 'none';
                volumeContainer.appendChild(volumeLabel);
                volumeContainer.appendChild(volumeSlider);
                volumeSlider.addEventListener('input', () => {
                    settings.gainValue = parseFloat(volumeSlider.value);
                    volumeLabel.textContent = `Громкость самопрослушивания: ${settings.gainValue.toFixed(1)}`;
                    saveSetting('gainValue', settings.gainValue);
                    if (gainNode) gainNode.gain.value = settings.gainValue;
                    volumeSlider.style.background = `linear-gradient(to right, #d9d9d9 ${((settings.gainValue - 0.1) / 2.9) * 100}%, #555 0%)`;
                });
            }
            if (key === 'voicePitch') {
                pitchContainer = document.createElement('div');
                pitchContainer.style.display = settings.voicePitch ? 'block' : 'none';
                pitchContainer.style.marginTop = '10px';
                const pitchLabel = document.createElement('span');
                pitchLabel.textContent = `0 - обычный голос, 0.40 - очень низкий: ${settings.pitchLevel.toFixed(2)}`;
                pitchLabel.style.fontSize = '14px';
                pitchLabel.style.color = '#fff';
                pitchLabel.style.fontWeight = 'bold';
                pitchLabel.style.textShadow = '0 0 3px rgba(255,255,255,0.5)';
                const pitchSlider = document.createElement('input');
                pitchSlider.type = 'range';
                pitchSlider.min = '-0.6';
                pitchSlider.max = '0.6';
                pitchSlider.step = '0.01';
                pitchSlider.value = settings.pitchLevel ?? 0;
                pitchSlider.style.width = '100%';
                pitchSlider.style.height = '8px';
                pitchSlider.style.background = `linear-gradient(to right, #d9d9d9 ${(settings.pitchLevel / 0.4) * 100}%, #555 0%)`;
                pitchSlider.style.borderRadius = '5px';
                pitchSlider.style.outline = 'none';
                pitchSlider.style.cursor = 'pointer';
                pitchSlider.style.appearance = 'none';
                pitchContainer.appendChild(pitchLabel);
                pitchContainer.appendChild(pitchSlider);
                pitchSlider.addEventListener('input', () => {
                    settings.pitchLevel = parseFloat(pitchSlider.value);
                    pitchLabel.textContent = `0 - обычный голос, 0.40 - очень низкий: ${settings.pitchLevel.toFixed(2)}`;
                    saveSetting('pitchLevel', settings.pitchLevel);
                    updatePitchLevel(settings.pitchLevel);
                    pitchSlider.style.background = `linear-gradient(to right, #d9d9d9 ${(settings.pitchLevel / 0.4) * 100}%, #555 0%)`;
                });
            }
            checkbox.addEventListener('change', () => {
                settings[key] = checkbox.checked;
                saveSetting(key, checkbox.checked);
                checkbox.style.background = checkbox.checked ? '#a8a8a8' : '#555';
                if (key === 'enableLoopback') {
                    if (checkbox.checked && globalStream) enableSelfListening(globalStream);
                    else if (audioContext) audioContext.close();
                    if (volumeContainer) volumeContainer.style.display = checkbox.checked ? 'block' : 'none';
                } else if (key === 'voiceControl') {
                    isVoiceControlEnabled = checkbox.checked;
                    if (voiceHintElement) voiceHintElement.style.display = checkbox.checked ? 'inline-block' : 'none';
                    if (checkbox.checked) {
                        if (!recognition) initSpeechRecognition();
                        recognition.start();
                    } else if (recognition) recognition.stop();
                } else if (key === 'autoVolume') {
                    if (checkbox.checked) {
                        const audio = document.querySelector('audio#audioStream');
                        if (audio && audio.srcObject) setupAutoVolume(audio.srcObject);
                    } else {
                        if (remoteAudioContext) remoteAudioContext.close();
                        if (volumeCheckIntervalId) clearInterval(volumeCheckIntervalId);
                    }
                } else if (key === 'voicePitch') {
                    updatePitchEffect(checkbox.checked);
                    if (pitchContainer) pitchContainer.style.display = checkbox.checked ? 'block' : 'none';
                }
            });
            if (key === 'voiceControl') div.appendChild(createVoiceHints());
            if (key === 'enableLoopback' && volumeContainer) div.appendChild(volumeContainer);
            if (key === 'voicePitch' && pitchContainer) div.appendChild(pitchContainer);
            return div;
        }
        audioSettings.appendChild(createToggle('Self-listening', 'enableLoopback'));
        audioSettings.appendChild(createToggle('Auto-volume', 'autoVolume'));
        audioSettings.appendChild(createToggle('Voice Pitch', 'voicePitch'));
        audioSettings.appendChild(createToggle('Voice Control', 'voiceControl'));
        container.appendChild(audioSettings);
        container.appendChild(createThemeSelector());
        AN_registerHotkey();
        container.appendChild(createGamesSection());
    const indicator = document.createElement('div');
    indicator.textContent = '🚫 Cookies+Storage blocked';
    indicator.style.marginTop = '4px';
    indicator.style.color = '#ff4d4d';
    indicator.style.fontWeight = 'bold';
    indicator.style.fontSize = '13px';
    indicator.style.textAlign = 'center';
    indicator.style.textShadow = '0 0 3px rgba(255,255,255,0.5)';
    container.appendChild(indicator);

// === Background button в стиле Games ===
const bgBtn = document.createElement('div');
bgBtn.textContent = '🌆 Background';
bgBtn.style.color = '#d9d9d9';
bgBtn.style.textAlign = 'center';
bgBtn.style.fontWeight = 'bold';
bgBtn.style.cursor = 'pointer';
bgBtn.style.padding = '6px';
bgBtn.style.borderRadius = '8px';
bgBtn.style.background = 'rgba(35, 35, 35, 0.6)';
bgBtn.style.backdropFilter = 'blur(12px) saturate(140%)';
bgBtn.style.boxShadow = '0 2px 6px rgba(0,0,0,0.4)';
bgBtn.style.marginTop = '6px';

// Скрытый input для загрузки изображения
const fileInput = document.createElement('input');
fileInput.type = 'file';
fileInput.accept = 'image/*';
fileInput.style.display = 'none';

fileInput.addEventListener('change', e => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = ev => {
        createBackgroundModal(ev.target.result, finalImg => {
            document.body.style.backgroundImage = `url(${finalImg})`;
            document.body.style.backgroundSize = "cover";
            document.body.style.backgroundPosition = "center";
            document.body.style.backgroundRepeat = "no-repeat";
        });
    };
    reader.readAsDataURL(file);
});// Клик открывает выбор файла
bgBtn.addEventListener('click', () => fileInput.click());

container.appendChild(bgBtn);
container.appendChild(fileInput);

const bgMusicContainer = document.createElement('div');
bgMusicContainer.style.marginTop = '15px';
const bgLabel = document.createElement('span');
bgLabel.textContent = `Aura: ${Math.round(backgroundAudio.volume * 99999999999)}%`;
bgLabel.style.fontSize = '14px';
bgLabel.style.color = '#fff';
bgLabel.style.fontWeight = 'bold';
bgLabel.style.display = 'block';
bgLabel.style.marginBottom = '8px';
const bgSliderWrapper = document.createElement('div');
bgSliderWrapper.style.display = 'flex';
bgSliderWrapper.style.alignItems = 'center';
bgSliderWrapper.style.gap = '10px';
const bgSlider = document.createElement('input');
bgSlider.type = 'range';
bgSlider.id = 'bg-music-slider';
bgSlider.min = '0';
bgSlider.max = '1';
bgSlider.step = '0.001';
bgSlider.value = backgroundAudio.volume;
bgSlider.style.flex = '1';
bgSlider.style.cursor = 'pointer';
const bgMuteBtn = document.createElement('button');
bgMuteBtn.id = 'bg-music-mute';
bgMuteBtn.textContent = backgroundAudio.muted ? '🔇' : '🔊';
bgMuteBtn.style.width = '36px';
bgMuteBtn.style.height = '36px';
bgMuteBtn.style.borderRadius = '50%';
bgMuteBtn.style.border = 'none';
bgMuteBtn.style.cursor = 'pointer';
bgMuteBtn.style.fontSize = '18px';
bgMuteBtn.style.background = 'linear-gradient(135deg,#444,#8f94fb)';
bgMuteBtn.style.color = '#fff';
bgMuteBtn.style.boxShadow = '0 3px 8px rgba(78,84,200,.4)';
bgMuteBtn.addEventListener('click', () => {
    backgroundAudio.muted = !backgroundAudio.muted;
    bgMuteBtn.textContent = backgroundAudio.muted ? '🔇' : '🔊';
    localStorage.setItem('bgMusicMuted', backgroundAudio.muted);
});
bgSlider.addEventListener('input', () => {
    backgroundAudio.volume = parseFloat(bgSlider.value);
    bgLabel.textContent = `Aura: ${Math.round(backgroundAudio.volume * 99999999999)}%`;
    localStorage.setItem('bgMusicVolume', backgroundAudio.volume);
});
const savedBgVol = localStorage.getItem('bgMusicVolume');
if (savedBgVol !== null) {
    backgroundAudio.volume = parseFloat(savedBgVol);
    bgSlider.value = backgroundAudio.volume;
    bgLabel.textContent = `Aura: ${Math.round(backgroundAudio.volume * 100)}%`;
}
const savedBgMuted = localStorage.getItem('bgMusicMuted');
if (savedBgMuted !== null) {
    backgroundAudio.muted = (savedBgMuted === 'true');
    bgMuteBtn.textContent = backgroundAudio.muted ? '🔇' : '🔊';
}
bgSliderWrapper.appendChild(bgSlider);
bgSliderWrapper.appendChild(bgMuteBtn);
bgMusicContainer.appendChild(bgLabel);
bgMusicContainer.appendChild(bgSliderWrapper);
container.appendChild(bgMusicContainer);
    const skipBtn = document.createElement('button');
    skipBtn.textContent = '💔 Skip (F2)';
    skipBtn.style.width = '100%';
    skipBtn.style.marginTop = '10px';
    skipBtn.style.padding = '10px';
    skipBtn.style.borderRadius = '10px';
    skipBtn.style.background = 'linear-gradient(135deg,#444,#ff4d4d)';
    skipBtn.style.color = '#fff';
    skipBtn.style.border = 'none';
    skipBtn.style.cursor = 'pointer';
    skipBtn.style.fontWeight = 'bold';
    skipBtn.style.boxShadow = '0 4px 12px rgba(255,77,77,.4)';
    skipBtn.addEventListener('click', () => {
        if (typeof window.skipConversation === 'function') {
            window.skipConversation();
        } else {
            document.dispatchEvent(new CustomEvent('AN_triggerSkip'));
        }
    });
    skipBtn.addEventListener('mouseenter', ()=>{
        skipBtn.style.transform='translateY(-1px)';
        skipBtn.style.boxShadow='0 6px 16px rgba(255,77,77,.6)';
    });
    skipBtn.addEventListener('mouseleave', ()=>{
        skipBtn.style.transform='translateY(0)';
        skipBtn.style.boxShadow='0 4px 12px rgba(255,77,77,.4)';
    });
    container.appendChild(skipBtn);
    document.body.appendChild(container);
        try {
            container.style.background = 'rgba(43,43,43,1)';
            container.style.backdropFilter = 'blur(18px) saturate(160%)';
            container.style.border = '1px solid rgba(255,255,255,0.18)';
            container.style.boxShadow = '0 12px 28px rgba(0,0,0,0.55)';
            container.style.width = '280px';
            container.style.color = '#f0f0f0';
            container.style.fontFamily = "'Inter','Segoe UI',sans-serif";
            const _btns = Array.from(container.querySelectorAll('button')).filter(b=>!['mic-toggle','headphone-toggle'].includes(b.id));
            _btns.forEach(btn => {
                btn.style.border = 'none';
                btn.style.borderRadius = '12px';
                btn.style.background = 'linear-gradient(135deg,#888,#8f94fb)';
                btn.style.color = '#fff';
                btn.style.boxShadow = '0 4px 12px rgba(78,84,200,.4)';
                btn.style.transition = 'transform .2s ease, box-shadow .2s ease';
                btn.addEventListener('mouseenter', ()=>{ btn.style.transform='translateY(-1px)'; btn.style.boxShadow='0 6px 16px rgba(78,84,200,.6)'; });
                btn.addEventListener('mouseleave', ()=>{ btn.style.transform='translateY(0)'; btn.style.boxShadow='0 4px 12px rgba(78,84,200,.4)'; });
            });
            ['mic-toggle','headphone-toggle'].forEach(id=>{
                const b = container.querySelector('#'+id);
                if(!b) return;
                b.style.border = 'none';
                b.style.borderRadius = '12px';
                b.style.background = 'linear-gradient(135deg,#888,#8f94fb)';
                b.style.boxShadow = '0 4px 12px rgba(143,148,251, 1)';
                b.style.transition = 'transform .2s ease, box-shadow .2s ease';
                b.addEventListener('mouseenter', ()=>{ b.style.transform='scale(1.08)'; });
                b.addEventListener('mouseleave', ()=>{ b.style.transform='scale(1.0)'; });
            });
            if (typeof slider !== 'undefined') {
                slider.style.background = toggleInput.checked ? '#888' : 'rgba(255,255,255,0.15)';
                slider.style.boxShadow = 'inset 0 2px 6px rgba(0,0,0,0.35)';
                slider.style.border = '1px solid rgba(255,255,255,0.18)';
                slider.style.borderRadius = '999px';
            }
            if (typeof sliderCircle !== 'undefined') {
                sliderCircle.style.background = '#fff';
                sliderCircle.style.boxShadow = '0 2px 8px rgba(0,0,0,0.25)';
            }
            container.querySelectorAll('select, input[type="text"], input[type="number"]').forEach(el=>{
                el.style.background = 'rgba(255,255,255,0.06)';
                el.style.border = '1px solid rgba(255,255,255,0.18)';
                el.style.color = '#fff';
                el.style.borderRadius = '10px';
            });
            container.querySelectorAll('input[type="range"]').forEach(r=>{
                r.style.background = 'transparent';
                r.style.accentColor = '#8f94fb';
            });
            const _glassCSS = document.createElement('style');
            _glassCSS.textContent = `
              #settings-container hr{border-color:rgba(255,255,255,0.15);}
              #settings-container .card{
                 background: rgba(35, 35, 35, 0.6);
      backdrop-filter: blur(0px) saturate(140%);
                 border: 1px solid rgba(255,255,255,0.18);
                 border-radius: 12px;
                 box-shadow: inset 0 1px 3px rgba(255,255,255,0.08);
              }
              #settings-container select:hover{ background: rgba(35, 35, 35, 0.6);
      backdrop-filter: blur(0px) saturate(140%); }
              #settings-container input[type="range"]::-webkit-slider-thumb{
                 appearance:none; width:16px; height:16px; border-radius:16px; background:#fff; box-shadow:0 0 6px rgba(0,0,0,0.35);
              }
              #settings-container input[type="range"]::-moz-range-thumb{
                 width:16px; height:16px; border:none; border-radius:16px; background:#fff; box-shadow:0 0 6px rgba(0,0,0,0.35);
              }
            `;
            document.head.appendChild(_glassCSS);
        } catch(_e) { console.warn('[AN] Glass redesign failed', _e); }
        const styleSheet = document.createElement('style');
        styleSheet.textContent = `
    select, option {
        background: #212126 !important;
        color: #fff !important;
    }
    select:hover, option:hover {
        background: #2e2e33 !important;
    }
    select:focus {
        border-color: #a8a8a8;
        outline: none;
    }
            input[type="range"]::-webkit-slider-thumb {
                appearance: none;
                width: 16px;
                height: 16px;
                background: rgba(35, 35, 35, 0.6);
      backdrop-filter: blur(0px) saturate(140%);
                border-radius: 50%;
                cursor: pointer;
                box-shadow: 0 0 5px #d9d9d9;
            }
            select:hover {
                background: rgba(35, 35, 35, 0.6);
      backdrop-filter: blur(0px) saturate(140%);
            }
            select:focus {
                border-color: #a8a8a8;
            }
        `;
        document.head.appendChild(styleSheet);
        toggleInput.addEventListener('change', (e) => toggleAutoMode(e.target.checked));
    }
    function initObserver() {
        observer = new MutationObserver((mutations) => {
            mutations.forEach((mutation) => {
                if (mutation.addedNodes.length || mutation.removedNodes.length) {
                    checkAndClickButton();
                    const audio = document.querySelector('audio#audioStream');
                    if (audio && audio.srcObject && settings.autoVolume) setupAutoVolume(audio.srcObject);
                    if (audio && !audio.dataset.endHooked) {
                        audio.addEventListener('emptied', () => { try { playNotificationOnEnd(); } catch(e){} });
                        audio.addEventListener('pause', () => { try { if (!audio.srcObject || audio.readyState === 0) playNotificationOnEnd(); } catch(e){} });
                        audio.addEventListener('ended', () => { try { playNotificationOnEnd(); } catch(e){} });
                        audio.addEventListener('abort', () => { try { playNotificationOnEnd(); } catch(e){} });
                        audio.addEventListener('stalled', () => { try { if (!audio.srcObject) playNotificationOnEnd(); } catch(e){} });
                        audio.dataset.endHooked = 'true';
                    }
                    const timerElement = document.querySelector('.timer-label');
                    if (timerElement && timerElement.textContent === '00:00' && !conversationTimer) {
                            playNotificationOnStart();
startConversationTimer();}
                    if (!timerElement && conversationTimer) {
                            playNotificationOnEnd();
stopConversationTimer();}
                    const stopButton = document.querySelector('button.btn.btn-lg.stop-talk-button');
                    if (stopButton && !stopButton.dataset.listenerAdded) {
                        stopButton.addEventListener('click', () => {
                            setTimeout(() => {
                                const confirmButton = document.querySelector('button.swal2-confirm.swal2-styled');
                                if (confirmButton && !confirmButton.dataset.listenerAdded) {
                                    confirmButton.addEventListener('click', playNotificationOnEnd);
                                    confirmButton.dataset.listenerAdded = 'true';
                                }
                            }, 500);
                        });
                        stopButton.dataset.listenerAdded = 'true';
                    }
                }
            });
        });
        observer.observe(document.body, { childList: true, subtree: true });
    }
    navigator.mediaDevices.getUserMedia = ((original) => {
        return async (constraints) => {
            if (constraints?.audio) {
                constraints.audio = {
                    ...constraints.audio,
                    autoGainControl: settings.autoGainControl,
                    noiseSuppression: settings.noiseSuppression,
                    echoCancellation: settings.echoCancellation
                };
            }
            const stream = await original.call(navigator.mediaDevices, constraints);
            micStream = stream;
            const processedStream = await createPitchShiftedStream(stream);
            globalStream = processedStream;
            if (globalStream && isMicMuted) {
                globalStream.getAudioTracks().forEach(track => {
                    track.enabled = false;
                });
            }
            if (settings.enableLoopback) enableSelfListening(processedStream);
            return processedStream;
        };
    })(navigator.mediaDevices.getUserMedia);
    const originalSet = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'srcObject').set;
    Object.defineProperty(HTMLMediaElement.prototype, 'srcObject', {
        set: function(stream) {
            originalSet.call(this, stream);
            if (this.id === 'audioStream' && stream && settings.autoVolume) setupAutoVolume(stream);
        }
    });
let rainCanvas, rainCtx;
let raindrops = [];
let splashes = [];
let rainDensity = 0;
let rainSpeedFactor = 1;
let rainLengthFactor = 1;
function initRain() {
    rainCanvas = document.createElement('canvas');
    rainCanvas.id = 'rain-canvas';
    rainCanvas.style.position = 'fixed';
    rainCanvas.style.top = '0';
    rainCanvas.style.left = '0';
    rainCanvas.style.width = '100%';
    rainCanvas.style.height = '100%';
    rainCanvas.style.pointerEvents = 'none';
    rainCanvas.style.zIndex = '9998';
    document.body.appendChild(rainCanvas);
    rainCanvas.width = window.innerWidth;
    rainCanvas.height = window.innerHeight;
    rainCtx = rainCanvas.getContext('2d');
    window.addEventListener('resize', () => {
        rainCanvas.width = window.innerWidth;
        rainCanvas.height = window.innerHeight;
    });
    requestAnimationFrame(animateRain);
}
function createRaindrop() {
    return {
        x: Math.random() * rainCanvas.width,
        y: Math.random() * rainCanvas.height,
        length: (8 + Math.random() * 12) * rainLengthFactor,
        speed: (2 + Math.random() * 3) * rainSpeedFactor,
        opacity: 0.2 + Math.random() * 0.3
    };
}
function createSplash(x, y) {
    return {
        x,
        y,
        radius: 1,
        maxRadius: 3 + Math.random() * 5,
        opacity: 0.6,
        decay: 0.02 + Math.random() * 0.02
    };
}
function animateRain() {
    rainCtx.clearRect(0, 0, rainCanvas.width, rainCanvas.height);
    while (raindrops.length < rainDensity) {
        raindrops.push(createRaindrop());
    }
    if (raindrops.length > rainDensity) {
        raindrops.splice(rainDensity);
    }
    rainCtx.lineWidth = 1;
    rainCtx.lineCap = 'round';
    for (let drop of raindrops) {
        rainCtx.strokeStyle = `rgba(174,194,224,${drop.opacity})`;
        rainCtx.beginPath();
        rainCtx.moveTo(drop.x, drop.y);
        rainCtx.lineTo(drop.x, drop.y + drop.length);
        rainCtx.stroke();
        drop.y += drop.speed;
        if (drop.y > rainCanvas.height) {
            splashes.push(createSplash(drop.x, rainCanvas.height));
            drop.x = Math.random() * rainCanvas.width;
            drop.y = -drop.length;
            drop.length = (8 + Math.random() * 12) * rainLengthFactor;
            drop.speed = (2 + Math.random() * 3) * rainSpeedFactor;
        }
    }
    for (let i = splashes.length - 1; i >= 0; i--) {
        const s = splashes[i];
        rainCtx.beginPath();
        rainCtx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
        rainCtx.strokeStyle = `rgba(174,194,224,${s.opacity})`;
        rainCtx.lineWidth = 1;
        rainCtx.stroke();
        s.radius += 0.3;
        s.opacity -= s.decay;
        if (s.radius > s.maxRadius || s.opacity <= 0) {
            splashes.splice(i, 1);
        }
    }
    requestAnimationFrame(animateRain);
}
async function init() {
        console.log('Инициализация скрипта...');
        createSettingsUI();
        applyTheme(settings.selectedTheme);
        checkAndClickButton();
        initObserver();
        await initSpeechRecognition();
        playBackgroundMusic();
        const tgBtn = document.createElement('a');
        tgBtn.href = 'https://t.me/chapavishnya';
        tgBtn.target = '_blank';
        tgBtn.textContent = '✈';
        tgBtn.style.position = 'fixed';
        tgBtn.style.top = '10px';
        tgBtn.style.left = '10px';
        tgBtn.style.fontSize = '20px';
        tgBtn.style.zIndex = '10000';
        tgBtn.style.padding = '4px 8px';
        tgBtn.style.borderRadius = '8px';
tgBtn.style.background = 'linear-gradient(135deg,#000000,#4d4d4d)';
        tgBtn.style.color = '#fff';
        tgBtn.style.textDecoration = 'none';
        tgBtn.style.boxShadow = '0 2px 6px rgba(0,0,0,0.4)';
        tgBtn.style.transition = 'transform .2s ease, box-shadow .2s ease';
        tgBtn.addEventListener('mouseenter', ()=>{
            tgBtn.style.transform='scale(1.1)';
            tgBtn.style.boxShadow='0 4px 12px rgba(0,0,0,0.6)';
        });
        tgBtn.addEventListener('mouseleave', ()=>{
            tgBtn.style.transform='scale(1)';
            tgBtn.style.boxShadow='0 2px 6px rgba(0,0,0,0.4)';
        });
        document.body.appendChild(tgBtn);
        initRain();
        const bgSlider = document.querySelector('#bg-music-slider');
        if (bgSlider) {
            const updateRainFromVolume = () => {
                const vol = parseFloat(bgSlider.value);
                rainDensity = Math.floor(vol * 1200);
                rainSpeedFactor = 0.5 + vol * 3.5;
                rainLengthFactor = 0.5 + vol * 2.5;
            };
            bgSlider.addEventListener('input', updateRainFromVolume);
            updateRainFromVolume();
        }
        console.log('Инициализация завершена');
    }
    window.addEventListener('load', () => {
        console.log('Страница загружена, запускаем init');
        init();
    });
})();
(function(){
  'use strict';
  const HK_KEY = 'ANX_skipHotkey_v43';
  const STAT_KEY = 'ANX_stats_v43';
  const normKey = k => (!k ? '' : (k.length === 1 ? k.toLowerCase() : k));
  function loadHotkey(){
    try{ const o = JSON.parse(localStorage.getItem(HK_KEY)||'null'); if(o && o.key) return o; }catch(e){}
    return { key:'F2', ctrl:false, alt:false, shift:false, meta:false };
  }
  function saveHotkey(hk){
    localStorage.setItem(HK_KEY, JSON.stringify(hk));
  }
  function label(hk){
    const p=[]; if(hk.ctrl)p.push('Ctrl'); if(hk.alt)p.push('Alt'); if(hk.shift)p.push('Shift'); if(hk.meta)p.push('Meta'); p.push((hk.key||'F2').toUpperCase()); return p.join('+');
  }
  function matchHotkey(hk, ev){
    return !!hk &&
      !!hk.ctrl === !!ev.ctrlKey &&
      !!hk.alt === !!ev.altKey &&
      !!hk.shift === !!ev.shiftKey &&
      !!hk.meta === !!ev.metaKey &&
      normKey(ev.key) === normKey(hk.key);
  }
  function loadStats(){ try { return JSON.parse(localStorage.getItem(STAT_KEY) || '{}'); } catch(e){ return {}; } }
  function saveStats(s){ localStorage.setItem(STAT_KEY, JSON.stringify(s)); }
  let stats = loadStats();
  stats.skips ??= 0;
  stats.starts ??= 0;
  stats.sessions ??= 0;
  stats.sumDurations ??= 0;
  stats.maxDuration ??= 0;
  stats.totalTime ??= 0;
  stats.byTrigger ??= {hotkey:0, button:0, voice:0, other:0};
  stats.rtc ??= { rtt:0, jitter:0, inKbps:0, outKbps:0, packetsLostIn:0, packetsLostOut:0 };
  stats.peerCity ??= '—';
  let currentStart = null;
  const fmtTime = (sec0)=>{
    let sec = sec0|0; if(!sec) return '0с';
    const h = Math.floor(sec/3600), m = Math.floor((sec%3600)/60), s = sec%60;
    return h?`${h}ч ${m}м ${s}с`:(m?`${m}м ${s}с`:`${s}с`);
  };
  const avgDur = ()=> stats.sessions ? (stats.sumDurations / stats.sessions | 0) : 0;
  function markStart(){
    stats.starts++;
    currentStart = Date.now();
    saveStats(stats);
    renderStats();
  }
  function markSkip(source='other'){
    stats.skips++;
    stats.byTrigger[source] = (stats.byTrigger[source]||0)+1;
    if (currentStart){
      const dur = ((Date.now()-currentStart)/1000|0);
      stats.sessions++; stats.sumDurations += dur; stats.totalTime += dur;
      if (dur > stats.maxDuration) stats.maxDuration = dur;
      currentStart = null;
    }
    saveStats(stats);
    renderStats();
  }
  async function forceSkip(source='hotkey'){
    const stopSel = 'button.btn.btn-lg.stop-talk-button, button.stop-talk-button, .stop-talk-button';
    const stopBtn = document.querySelector(stopSel);
    if (stopBtn){
      stopBtn.click();
      const t0 = Date.now();
      while (Date.now() - t0 < 3000){
        const ok = document.querySelector('button.swal2-confirm.swal2-styled, .swal2-actions .swal2-confirm');
        if (ok){ ok.click(); break; }
        await new Promise(r => setTimeout(r, 120));
      }
      markSkip(source);
      return true;
    }
    const btn = Array.from(document.querySelectorAll('button')).find(b => /скип|пропустить|следующий|skip|next/i.test((b.textContent||'').trim()));
    if (btn){ btn.click(); markSkip(source); return true; }
    document.dispatchEvent(new CustomEvent('ANX_triggerSkip'));
    markSkip(source);
    return true;
  }
  const peerConnections = new Set();
  const OriginalPC = window.RTCPeerConnection || window.webkitRTCPeerConnection;
  if (OriginalPC){
    const Patched = function(...args){
      const pc = new OriginalPC(...args);
      peerConnections.add(pc);
      pc.addEventListener('track', (ev)=>{ try{ if(ev && ev.streams && ev.streams.length) markStart(); }catch(e){} });
      const _close = pc.close.bind(pc);
      pc.close = function(){ try{peerConnections.delete(pc);}catch(e){}; return _close(); };
      return pc;
    };
    Patched.prototype = OriginalPC.prototype;
    window.RTCPeerConnection = Patched;
  }
  async function pollRTC(){
    try{
      let inBytesNow=0, outBytesNow=0;
      let inPrev = pollRTC._inPrev || 0, outPrev = pollRTC._outPrev || 0;
      let rtt=0, jitter=0, plIn=0, plOut=0;
      for (const pc of peerConnections){
        const rep = await pc.getStats();
        rep.forEach(r => {
          if (r.type==='inbound-rtp' && r.kind==='audio'){
            inBytesNow += r.bytesReceived||0;
            plIn += r.packetsLost||0;
            jitter = Math.max(jitter, r.jitter||0);
            rtt = Math.max(rtt, r.roundTripTime||0);
          }
          if (r.type==='outbound-rtp' && r.kind==='audio'){
            outBytesNow += r.bytesSent||0;
            plOut += r.packetsLost||0;
          }
          if (r.type==='remote-inbound-rtp' && r.kind==='audio'){
            rtt = Math.max(rtt, r.roundTripTime||0);
          }
        });
      }
      const inDelta = Math.max(0, inBytesNow - inPrev);
      const outDelta = Math.max(0, outBytesNow - outPrev);
      stats.rtc.inKbps  = Math.round((inDelta*8)/1000);
      stats.rtc.outKbps = Math.round((outDelta*8)/1000);
      stats.rtc.rtt = Math.round((rtt||0)*1000);
      stats.rtc.jitter = Math.round((jitter||0)*1000);
      stats.rtc.packetsLostIn = plIn|0;
      stats.rtc.packetsLostOut = plOut|0;
      pollRTC._inPrev = inBytesNow;
      pollRTC._outPrev = outBytesNow;
      saveStats(stats);
      renderStats();
    }catch(e){}
  }
  setInterval(pollRTC, 2000);
  function tryScrapeCity(){
    try{
      const el = Array.from(document.querySelectorAll('div,span,p,li')).find(x => /город|city|страна|location/i.test(x.textContent||''));
      if (el){
        const txt = (el.textContent||'').trim();
        let city = txt.split(':').slice(1).join(':').trim();
        if (!city){
          const words = txt.split(/\s+/).slice(-3).join(' ');
          city = words;
        }
        if (city && city.length < 64){
          stats.peerCity = city;
          saveStats(stats);
          renderStats();
        }
      }
    }catch(e){}
  }
  setInterval(tryScrapeCity, 3000);
  function attachButtonObservers(){
    const startSel = ['button.start-talk-button','button.btn.btn-lg.start-talk-button','button.find-button','.start-talk-button','.find-button'];
    const stopSel  = ['button.stop-talk-button','button.btn.btn-lg.stop-talk-button','.stop-talk-button'];
    startSel.forEach(sel => document.querySelectorAll(sel).forEach(b => {
      if (b && !b.__anx_bound_s){
        b.__anx_bound_s = true;
        b.addEventListener('click', () => setTimeout(markStart, 50), {capture:true});
      }
    }));
    stopSel.forEach(sel => document.querySelectorAll(sel).forEach(b => {
      if (b && !b.__anx_bound_p){
        b.__anx_bound_p = true;
        b.addEventListener('click', () => setTimeout(()=>markSkip('button'), 50), {capture:true});
      }
    }));
  }
  const mo = new MutationObserver(()=>attachButtonObservers());
  mo.observe(document.documentElement, {subtree:true, childList:true, attributes:false});
  attachButtonObservers();
  (function hookSpeech(){
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return;
    const Orig = SR;
    const Patched = function(...args){
      const rec = new Orig(...args);
      const origHandler = rec.onresult;
      rec.onresult = function(ev){
        try{
          if (ev && ev.results){
            for (let i=0;i<ev.results.length;i++){
              const r = ev.results[i];
              if (r && r[0] && typeof r[0].transcript === 'string'){
                const t = r[0].transcript.trim().toLowerCase();
                if (/позор/i.test(t)){ forceSkip('voice'); break; }
              }
            }
          }
        }catch(e){}
        if (typeof origHandler === 'function') return origHandler.call(this, ev);
      };
      return rec;
    };
    Patched.prototype = Orig.prototype;
    window.SpeechRecognition = Patched;
    window.webkitSpeechRecognition = Patched;
  })();
})();
function openSnakeGame() {
    if (document.getElementById('snake-game-window')) return;
    const win = document.createElement('div');
    win.id = 'snake-game-window';
    win.style.position = 'fixed';
    win.style.top = '120px';
    win.style.left = '120px';
    win.style.zIndex = '999999';
    win.style.background = '#111';
    win.style.border = '2px solid #c3c3c3';
    win.style.borderRadius = '10px';
    win.style.boxShadow = '0 0 15px #c3c3c3';
    win.style.width = '220px';
    win.style.userSelect = 'none';
window.addEventListener('keydown', function handler(e){
if(e.key.toLowerCase() === 'r'){
if(document.getElementById('snake-game-window')){
win.remove();
openSnakeGame();
}
}
});
    const header = document.createElement('div');
    header.style.cursor = 'move';
    header.style.background = '#c3c3c3';
    header.style.color = '#000';
    header.style.padding = '2px 6px';
    header.style.borderRadius = '8px 8px 0 0';
    header.textContent = '🐍 Snake';
    win.appendChild(header);
    const closeBtn = document.createElement('span');
    closeBtn.textContent = ' ✖';
    closeBtn.style.float = 'right';
    closeBtn.style.cursor = 'pointer';
    closeBtn.onclick = ()=> win.remove();
    header.appendChild(closeBtn);
    const scoreLabel = document.createElement('div');
    scoreLabel.style.color = '#0f0';
    scoreLabel.style.fontFamily = 'monospace';
    scoreLabel.style.fontSize = '14px';
    scoreLabel.style.textAlign = 'center';
    scoreLabel.style.margin = '4px 0';
    scoreLabel.textContent = 'Очки: 0';
    win.appendChild(scoreLabel);
    const canvas = document.createElement('canvas');
    canvas.width = 200;
    canvas.height = 200;
    canvas.style.background = '#000';
    canvas.style.display = 'block';
    canvas.style.margin = '5px auto';
    win.appendChild(canvas);
    document.body.appendChild(win);
    let offsetX=0, offsetY=0, isDown=false;
    header.onmousedown = (e)=>{isDown=true;offsetX=e.clientX-win.offsetLeft;offsetY=e.clientY-win.offsetTop;};
    document.onmouseup = ()=>{isDown=false;};
    document.onmousemove = (e)=>{
        if(isDown){
            win.style.left = (e.clientX-offsetX)+'px';
            win.style.top = (e.clientY-offsetY)+'px';
        }
    };
    const ctx = canvas.getContext('2d');
    const box = 10;
    let snake = [{x:100,y:100}];
    let dir = null;
    let food = {x: Math.floor(Math.random()*20)*10, y: Math.floor(Math.random()*20)*10};
    let score = 0;
    document.addEventListener('keydown', function(e){
        if (e.key === 'ArrowLeft' && dir!=='RIGHT') dir='LEFT';
        else if (e.key === 'ArrowUp' && dir!=='DOWN') dir='UP';
        else if (e.key === 'ArrowRight' && dir!=='LEFT') dir='RIGHT';
        else if (e.key === 'ArrowDown' && dir!=='UP') dir='DOWN';
    });
    function draw() {
        ctx.fillStyle = '#000';
        ctx.fillRect(0,0,200,200);
        for (let i=0;i<snake.length;i++){
            ctx.fillStyle = i===0?'#0f0':'#0a0';
            ctx.fillRect(snake[i].x, snake[i].y, box, box);
        }
        ctx.fillStyle='#f00';
        ctx.fillRect(food.x, food.y, box, box);
        let headX = snake[0].x;
        let headY = snake[0].y;
        if (dir==='LEFT') headX-=box;
        if (dir==='UP') headY-=box;
        if (dir==='RIGHT') headX+=box;
        if (dir==='DOWN') headY+=box;
        if (headX===food.x && headY===food.y){
            food={x:Math.floor(Math.random()*20)*10,y:Math.floor(Math.random()*20)*10};
            score++;
            scoreLabel.textContent = 'Очки: ' + score;
        } else {
            snake.pop();
        }
        let newHead={x:headX,y:headY};
        if (headX<0||headY<0||headX>=200||headY>=200||snake.some(s=>s.x===headX&&s.y===headY)){
            clearInterval(game);
            alert('Game Over! Ваш счёт: ' + score);
            return;
        }
        snake.unshift(newHead);
    }
    let game=setInterval(draw,120);
}
function openPongGame() {
  const win = document.createElement("div");
  win.style.position = "fixed";
  win.style.right = "20px";
  win.style.bottom = "20px";
  win.style.width = "420px";
  win.style.height = "500px";
  win.style.background = "#c3c3c3";
  win.style.color = "#fff";
  win.style.border = "2px solid #444";
  win.style.borderRadius = "10px";
  win.style.display = "flex";
  win.style.flexDirection = "column";
  win.style.zIndex = "999999";
  document.body.appendChild(win);
  const header = document.createElement("div");
  header.textContent = "🏓 Pong";
  header.style.padding = "6px";
  header.style.background = "#222";
  header.style.cursor = "move";
  win.appendChild(header);
  const scoreEl = document.createElement("div");
  scoreEl.textContent = "0 : 0";
  scoreEl.style.padding = "6px";
  scoreEl.style.textAlign = "center";
  scoreEl.style.fontSize = "18px";
  win.appendChild(scoreEl);
    const closeBtn = document.createElement('span');
    closeBtn.textContent = ' ✖';
    closeBtn.style.float = 'right';
    closeBtn.style.cursor = 'pointer';
    closeBtn.onclick = ()=> win.remove();
    header.appendChild(closeBtn);
  const canvas = document.createElement("canvas");
  canvas.width = 400;
  canvas.height = 400;
  canvas.style.margin = "auto";
  canvas.style.background = "#000";
  win.appendChild(canvas);
  const ctx = canvas.getContext("2d");
  const paddleHeight = 70, paddleWidth = 10;
  let playerY = canvas.height/2 - paddleHeight/2;
  let aiY = canvas.height/2 - paddleHeight/2;
  const paddleSpeed = 6;
  let ballX = canvas.width/2, ballY = canvas.height/2;
  let ballSpeedX = 4, ballSpeedY = 3;
  const ballSize = 10;
  let playerScore = 0, aiScore = 0;
  let keys = {};
  document.addEventListener("keydown", e => keys[e.key] = true);
  document.addEventListener("keyup", e => keys[e.key] = false);
  function update() {
    if (keys["ArrowUp"] || keys["w"]) playerY -= paddleSpeed;
    if (keys["ArrowDown"] || keys["s"]) playerY += paddleSpeed;
    playerY = Math.max(0, Math.min(canvas.height-paddleHeight, playerY));
    if (aiY + paddleHeight/2 < ballY) aiY += paddleSpeed*0.6;
    else aiY -= paddleSpeed*0.6;
    aiY = Math.max(0, Math.min(canvas.height-paddleHeight, aiY));
    ballX += ballSpeedX;
    ballY += ballSpeedY;
    if (ballY < 0 || ballY > canvas.height-ballSize) ballSpeedY *= -1;
    if (ballX < paddleWidth && ballY > playerY && ballY < playerY+paddleHeight) {
      ballSpeedX *= -1;
      ballX = paddleWidth;
    }
    if (ballX > canvas.width-paddleWidth-ballSize && ballY > aiY && ballY < aiY+paddleHeight) {
      ballSpeedX *= -1;
      ballX = canvas.width-paddleWidth-ballSize;
    }
    if (ballX < 0) { aiScore++; resetBall(); }
    if (ballX > canvas.width) { playerScore++; resetBall(); }
    scoreEl.textContent = `${playerScore} : ${aiScore}`;
  }
  function resetBall() {
    ballX = canvas.width/2;
    ballY = canvas.height/2;
    ballSpeedX = (Math.random()>0.5?1:-1) * 4;
    ballSpeedY = (Math.random()>0.5?1:-1) * 3;
  }
  function draw() {
    ctx.fillStyle = "#000";
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.fillStyle = "#fff";
    ctx.fillRect(ballX, ballY, ballSize, ballSize);
    ctx.fillRect(0, playerY, paddleWidth, paddleHeight);
    ctx.fillRect(canvas.width-paddleWidth, aiY, paddleWidth, paddleHeight);
  }
  function loop() {
    update();
    draw();
    requestAnimationFrame(loop);
  }
  loop();
  (function makeDraggable(el,handle){
    let ox,oy,dx,dy,drag=false;
    handle.addEventListener("mousedown",e=>{
      drag=true; ox=e.clientX; oy=e.clientY;
      dx=el.offsetLeft; dy=el.offsetTop;
      function move(ev){
        if(!drag) return;
        el.style.left=(dx+(ev.clientX-ox))+"px";
        el.style.top =(dy+(ev.clientY-oy))+"px";
        el.style.right="auto"; el.style.bottom="auto";
      }
      function up(){drag=false;document.removeEventListener("mousemove",move);document.removeEventListener("mouseup",up);}
      document.addEventListener("mousemove",move);
      document.addEventListener("mouseup",up);
    });
  })(win,header);
}
function openTetrisGame() {
  const win = document.createElement('div');
  win.style.position = 'fixed';
  win.style.right = '20px';
  win.style.bottom = '20px';
  win.style.width = '350px';
  win.style.height = '660px';
  win.style.background = '#111';
  win.style.color = '#fff';
  win.style.border = '2px solid #444';
  win.style.borderRadius = '10px';
  win.style.display = 'flex';
  win.style.flexDirection = 'column';
  win.style.zIndex = '999999';
  document.body.appendChild(win);
  const header = document.createElement('div');
  header.textContent = '🎮 Tetris';
  header.style.padding = '6px';
  header.style.background = '#222';
  header.style.cursor = 'move';
  win.appendChild(header);
    const closeBtn = document.createElement('span');
    closeBtn.textContent = ' ✖';
    closeBtn.style.float = 'right';
    closeBtn.style.cursor = 'pointer';
    closeBtn.onclick = ()=> win.remove();
    header.appendChild(closeBtn);
  const canvas = document.createElement('canvas');
  canvas.width = 300;   // ширина 10 блоков × 30px
  canvas.height = 600;  // высота 20 блоков × 30px
  canvas.style.margin = 'auto';
  canvas.style.background = '#000';
  win.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  const COLS = 10, ROWS = 20, BLOCK = 30;
  let grid = Array.from({length: ROWS}, () => Array(COLS).fill(null));
  let score = 0;
  const SHAPES = [
    { shape: [[1,1,1,1]], color: '#00f' },      // I
    { shape: [[1,1],[1,1]], color: '#ff0' },    // O
    { shape: [[0,1,0],[1,1,1]], color: '#0f0' },// T
    { shape: [[0,1,1],[1,1,0]], color: '#f0f' },// S
    { shape: [[1,1,0],[0,1,1]], color: '#0ff' },// Z
    { shape: [[1,0,0],[1,1,1]], color: '#f00' },// J
    { shape: [[0,0,1],[1,1,1]], color: '#ffa500'} // L
  ];
  let piece = null;
  function newPiece() {
    const {shape, color} = SHAPES[Math.floor(Math.random()*SHAPES.length)];
    piece = {x:3,y:0,shape,color};
  }
  function drawBlock(x,y,color) {
    ctx.fillStyle = color;
    ctx.fillRect(x*BLOCK, y*BLOCK, BLOCK-1, BLOCK-1);
  }
  function draw() {
    ctx.clearRect(0,0,canvas.width,canvas.height);
    for (let y=0;y<ROWS;y++) {
      for (let x=0;x<COLS;x++) {
        if (grid[y][x]) drawBlock(x,y,grid[y][x]);
      }
    }
    if (piece) {
      for (let y=0;y<piece.shape.length;y++) {
        for (let x=0;x<piece.shape[y].length;x++) {
          if (piece.shape[y][x]) drawBlock(piece.x+x, piece.y+y, piece.color);
        }
      }
    }
  }
  function collide() {
    for (let y=0;y<piece.shape.length;y++) {
      for (let x=0;x<piece.shape[y].length;x++) {
        if (piece.shape[y][x]) {
          let nx = piece.x+x, ny=piece.y+y;
          if (nx<0||nx>=COLS||ny>=ROWS|| (ny>=0&&grid[ny][nx])) return true;
        }
      }
    }
    return false;
  }
  function merge() {
    for (let y=0;y<piece.shape.length;y++) {
      for (let x=0;x<piece.shape[y].length;x++) {
        if (piece.shape[y][x]) {
          grid[piece.y+y][piece.x+x] = piece.color;
        }
      }
    }
  }
  function clearLines() {
    let lines=0;
    for (let y=ROWS-1;y>=0;y--) {
      if (grid[y].every(c=>c)) {
        grid.splice(y,1);
        grid.unshift(Array(COLS).fill(null));
        lines++;
        y++;
      }
    }
    if (lines>0) {
      score+=lines*100;
      scoreEl.textContent="Счёт: "+score;
    }
  }
  function drop() {
    piece.y++;
    if (collide()) {
      piece.y--;
      merge();
      clearLines();
      newPiece();
      if (collide()) { // игра окончена
        grid = Array.from({length:ROWS},()=>Array(COLS).fill(null));
        score=0;
        scoreEl.textContent="Счёт: 0";
      }
    }
  }
  function loop() {
    drop();
    draw();
    setTimeout(loop,500);
  }
  document.addEventListener("keydown",e=>{
    if(!piece) return;
    if (e.key==="ArrowLeft") { piece.x--; if(collide()) piece.x++; }
    else if (e.key==="ArrowRight") { piece.x++; if(collide()) piece.x--; }
    else if (e.key==="ArrowDown") drop();
    else if (e.key==="ArrowUp") { // поворот
      let s = piece.shape;
      let rot = s[0].map((_,i)=>s.map(r=>r[i])).reverse();
      let old = piece.shape;
      piece.shape=rot;
      if (collide()) piece.shape=old;
    }
    draw();
  });
  newPiece(); draw(); loop();
  (function makeDraggable(el,handle){
    let ox,oy,dx,dy,drag=false;
    handle.addEventListener("mousedown",e=>{
      drag=true; ox=e.clientX; oy=e.clientY;
      dx=el.offsetLeft; dy=el.offsetTop;
      function move(ev){
        if(!drag) return;
        el.style.left=(dx+(ev.clientX-ox))+"px";
        el.style.top =(dy+(ev.clientY-oy))+"px";
        el.style.right="auto"; el.style.bottom="auto";
      }
      function up(){drag=false;document.removeEventListener("mousemove",move);document.removeEventListener("mouseup",up);}
      document.addEventListener("mousemove",move);
      document.addEventListener("mouseup",up);
    });
  })(win,header);
}


function createBackgroundModal(imgSrc, onApply) {
    // overlay + modal
    const overlay = document.createElement('div');
    overlay.style.position = 'fixed';
    overlay.style.top = '0';
    overlay.style.left = '0';
    overlay.style.width = '100%';
    overlay.style.height = '100%';
    overlay.style.background = 'rgba(0,0,0,0.75)';
    overlay.style.display = 'flex';
    overlay.style.alignItems = 'center';
    overlay.style.justifyContent = 'center';
    overlay.style.zIndex = '99999';

    const modal = document.createElement('div');
    modal.style.background = 'rgba(30,30,30,0.98)';
    modal.style.padding = '18px';
    modal.style.borderRadius = '12px';
    modal.style.boxShadow = '0 10px 30px rgba(0,0,0,0.6)';
    modal.style.width = '86%';
    modal.style.maxWidth = '980px';
    modal.style.height = '84%';
    modal.style.display = 'flex';
    modal.style.flexDirection = 'column';
    modal.style.gap = '12px';
    modal.style.color = '#fff';

    // header
    const title = document.createElement('div');
    title.textContent = '🎨 Настройка фона';
    title.style.fontSize = '18px';
    title.style.fontWeight = '600';
    modal.appendChild(title);

    // main area: canvas preview
    const previewWrap = document.createElement('div');
    previewWrap.style.flex = '1';
    previewWrap.style.display = 'flex';
    previewWrap.style.alignItems = 'center';
    previewWrap.style.justifyContent = 'center';
    previewWrap.style.background = '#000';
    previewWrap.style.border = '1px solid #444';
    previewWrap.style.borderRadius = '8px';
    previewWrap.style.overflow = 'hidden';
    previewWrap.style.position = 'relative';

    const canvas = document.createElement('canvas');
    canvas.width = 1280;
    canvas.height = 720;
    canvas.style.maxWidth = '100%';
    canvas.style.maxHeight = '100%';
    canvas.style.display = 'block';
    canvas.style.background = '#111';
    previewWrap.appendChild(canvas);
    modal.appendChild(previewWrap);

    // controls row
    const controls = document.createElement('div');
    controls.style.display = 'flex';
    controls.style.gap = '12px';
    controls.style.alignItems = 'center';

    // sliders
    const makeRange = (min,max,step,val) => {
        const input = document.createElement('input');
        input.type = 'range';
        input.min = min;
        input.max = max;
        input.step = step;
        input.value = val;
        input.style.flex = '1';
        return input;
    };

    const zoomSlider = makeRange(0.5,3,0.01,1);
    const xSlider = makeRange(-800,800,1,0);
    const ySlider = makeRange(-800,800,1,0);

    controls.appendChild(document.createTextNode('Zoom'));
    controls.appendChild(zoomSlider);
    controls.appendChild(document.createTextNode('X'));
    controls.appendChild(xSlider);
    controls.appendChild(document.createTextNode('Y'));
    controls.appendChild(ySlider);

    modal.appendChild(controls);

    // buttons
    const btnRow = document.createElement('div');
    btnRow.style.display = 'flex';
    btnRow.style.gap = '10px';
    btnRow.style.justifyContent = 'center';

    const applyBtn = document.createElement('button');
    applyBtn.textContent = '✅ Применить';
    applyBtn.style.padding = '8px 14px';
    applyBtn.style.border = 'none';
    applyBtn.style.borderRadius = '8px';
    applyBtn.style.background = '#2e7d32';
    applyBtn.style.color = '#fff';
    applyBtn.style.fontWeight = '700';

    const centerBtn = document.createElement('button');
    centerBtn.textContent = '🎯 Центрировать';
    centerBtn.style.padding = '8px 14px';
    centerBtn.style.border = 'none';
    centerBtn.style.borderRadius = '8px';
    centerBtn.style.background = '#1976d2';
    centerBtn.style.color = '#fff';
    centerBtn.style.fontWeight = '600';
    centerBtn.onclick = ()=>{ offsetX = 0; offsetY = 0; try{ xSlider.value = 0; ySlider.value = 0;}catch(e){}; draw(); try{ applyBackgroundLive(img.src, zoom, offsetX, offsetY); }catch(e){} };

    const resetBtn = document.createElement('button');
    resetBtn.textContent = '🔄 Сбросить';
    resetBtn.style.padding = '8px 14px';
    resetBtn.style.border = 'none';
    resetBtn.style.borderRadius = '8px';
    resetBtn.style.background = '#1565c0';
    resetBtn.style.color = '#fff';
    resetBtn.style.fontWeight = '600';

    const closeBtn = document.createElement('button');
    closeBtn.textContent = '❌ Отмена';
    closeBtn.style.padding = '8px 14px';
    closeBtn.style.border = 'none';
    closeBtn.style.borderRadius = '8px';
    closeBtn.style.background = '#c62828';
    closeBtn.style.color = '#fff';

    btnRow.appendChild(applyBtn);
    btnRow.appendChild(centerBtn);
    btnRow.appendChild(resetBtn);
    btnRow.appendChild(closeBtn);
    modal.appendChild(btnRow);

    overlay.appendChild(modal);
    document.body.appendChild(overlay);

    const ctx = canvas.getContext('2d');

    // state
    let img = new Image();
    let zoom = 1;
    let offsetX = 0;
    let offsetY = 0;
    let isDragging = false;
    let dragStartX = 0;
    let dragStartY = 0;

    // load initial image
    if (imgSrc) {
        img.onload = () => { draw(); };
        img.src = imgSrc;
    }

    function draw() {
        // maintain canvas 16:9 sized to modal previewWrap
        const rect = previewWrap.getBoundingClientRect();
        canvas.width = Math.max(320, Math.floor(rect.width));
        canvas.height = Math.max(180, Math.floor(rect.width*9/16)); // ensure 16:9 by width
        // center-based scale to cover
        ctx.clearRect(0,0,canvas.width,canvas.height);
        if (!img.src) return;
        const base = Math.max(canvas.width / img.width, canvas.height / img.height) * zoom;
        const w = img.width * base;
        const h = img.height * base;
        const x = (canvas.width - w)/2 + offsetX;
        const y = (canvas.height - h)/2 + offsetY;
        ctx.drawImage(img, x, y, w, h);

        // live apply to page
        try { applyBackgroundLive(img.src, zoom, offsetX, offsetY); } catch(e){ /*ignore*/ }
    }

    // sliders -> state
    zoomSlider.addEventListener('input', ()=>{ zoom = parseFloat(zoomSlider.value); draw(); });
    xSlider.addEventListener('input', ()=>{ offsetX = parseInt(xSlider.value); draw(); });
    ySlider.addEventListener('input', ()=>{ offsetY = parseInt(ySlider.value); draw(); });

    // drag support on canvas
    canvas.addEventListener('mousedown', (e)=>{ isDragging=true; dragStartX = e.clientX - offsetX; dragStartY = e.clientY - offsetY; canvas.style.cursor='grabbing'; });
    window.addEventListener('mousemove', (e)=>{ if(!isDragging) return; offsetX = e.clientX - dragStartX; offsetY = e.clientY - dragStartY; xSlider.value = offsetX; ySlider.value = offsetY; draw(); });
    window.addEventListener('mouseup', ()=>{ isDragging=false; canvas.style.cursor='default'; });

    // wheel zoom
    overlay.addEventListener('wheel', (e)=>{ 
        if (!img.src) return;
        e.preventDefault();
        zoom = Math.max(0.1, Math.min(5, zoom + (e.deltaY<0?0.1:-0.1)));
        zoomSlider.value = zoom;
        draw();
    }, { passive:false });

    // reset
    resetBtn.onclick = ()=>{ try{ localStorage.removeItem('customBackground'); }catch(e){}; const bg = document.getElementById('customBackground'); if (bg) bg.remove(); zoom=1; offsetX=0; offsetY=0; try{ zoomSlider.value=1; xSlider.value=0; ySlider.value=0; }catch(e){}; draw(); };

    // apply -> save & close
    applyBtn.onclick = ()=> {
        if (!img.src) return;
        applyBackground(img.src, zoom, offsetX, offsetY);
        if (typeof onApply === 'function') {
            try { onApply(img.src); } catch(e) {}
        }
        document.body.removeChild(overlay);
    };

    closeBtn.onclick = ()=> { document.body.removeChild(overlay); };

    // also allow changing source by drag-drop onto previewWrap
    previewWrap.addEventListener('dragover', e=>{ e.preventDefault(); });
    previewWrap.addEventListener('drop', e=>{ e.preventDefault(); const file = e.dataTransfer.files && e.dataTransfer.files[0]; if(file){ const reader = new FileReader(); reader.onload = ev=>{ img.onload = ()=>draw(); img.src = ev.target.result; }; reader.readAsDataURL(file); } });

    // expose for tests
    return { overlay, modal, draw, setImage: (src)=>{ img.src = src; } };
}


// --- Background application helpers ---
function applyBackgroundLive(imgSrc, scale, offsetX, offsetY) {
    try {
        let bgDiv = document.getElementById("customBackground");
        let imgEl = document.getElementById("customBackgroundImg");
        if (!bgDiv) {
            bgDiv = document.createElement("div");
            bgDiv.id = "customBackground";
            Object.assign(bgDiv.style, {
                position: "fixed",
                top: 0,
                left: 0,
                width: "100vw",
                height: "100vh",
                overflow: "hidden",
                zIndex: "-1",
                pointerEvents: "none"
            });
            imgEl = document.createElement("img");
            imgEl.id = "customBackgroundImg";
            imgEl.style.position = "absolute";
            imgEl.style.top = "0";
            imgEl.style.left = "0";
            imgEl.style.width = "100vw";
            imgEl.style.height = "100vh";
            imgEl.style.objectFit = "cover";
            imgEl.style.transformOrigin = "center center";
            bgDiv.appendChild(imgEl);
            document.body.prepend(bgDiv);
        }
        if (imgEl.src !== imgSrc) imgEl.src = imgSrc;
        imgEl.style.transform = `translate(${offsetX}px, ${offsetY}px) scale(${scale})`;
    } catch (e) {
        console.error('applyBackgroundLive error', e);
    }
}

function applyBackground(imgSrc, scale = 1, offsetX = 0, offsetY = 0) {
    applyBackgroundLive(imgSrc, scale, offsetX, offsetY);
    try {
        localStorage.setItem('customBackground', JSON.stringify({ imgSrc, scale, offsetX, offsetY }));
    } catch (e) {
        console.warn('Unable to save background to localStorage', e);
    }
}

window.addEventListener('DOMContentLoaded', () => {
    try {
        const saved = localStorage.getItem('customBackground');
        if (saved) {
            const obj = JSON.parse(saved);
            if (obj && obj.imgSrc) {
                applyBackground(obj.imgSrc, obj.scale || 1, obj.offsetX || 0, obj.offsetY || 0);
            }
        }
    } catch(e){ /* ignore */ }
});
