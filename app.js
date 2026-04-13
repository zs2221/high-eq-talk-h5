// 使用云函数作为代理，保护API Key
new Vue({
  el: '.container',
  data: {
    // 身份选项
    identityOptions: [
      { label: '不限', value: 'unlimited' },
      { label: '领导', value: 'superior' },
      { label: '客户', value: 'customer' },
      { label: '孩子的老师', value: 'teacher' },
      { label: '同事', value: 'colleague' },
      { label: '朋友', value: 'friend' },
      { label: '亲戚', value: 'family' },
      { label: '恋人', value: 'lover' }
    ],
    // 选择的身份
    selectedIdentity: 'unlimited',
    // 对方的话
    otherWords: '',
    // 回复字数选项
    wordCountOptions: [
      { label: '简短', value: 'short' },
      { label: '中等', value: 'medium' },
      { label: '详细', value: 'long' }
    ],
    // 选择的回复字数
    selectedWordCount: 'short',
    // 语气选项
    sceneOptions: [
      { label: '正常', value: 'general' },
      { label: '亲和', value: 'close' },
      { label: '礼貌', value: 'polite' },
      { label: '幽默', value: 'humorous' },
      { label: '互夸', value: 'praise' }
    ],
    // 选择的语气
    selectedScene: 'general',
    // 是否可以生成回复
    canGenerate: false,
    // 回复结果
    replyResult: '',
    // 弹窗显示状态
    showModal: false,
    // 加载状态
    loading: false,
    loadingText: '思考中',
    // Toast提示
    toast: {
      show: false,
      message: ''
    }
  },
  methods: {
    // 选择对方身份
    selectIdentity(value) {
      this.selectedIdentity = value;
      this.checkCanGenerate();
    },

    // 选择回复字数
    selectWordCount(value) {
      this.selectedWordCount = value;
      this.checkCanGenerate();
    },

    // 选择语气
    selectScene(value) {
      this.selectedScene = value;
      this.checkCanGenerate();
    },

    // 检查是否可以生成回复
    checkCanGenerate() {
      this.canGenerate = this.selectedIdentity && 
                         this.otherWords.trim() && 
                         this.selectedWordCount && 
                         this.selectedScene;
    },

    // 显示Toast提示
    showToast(message) {
      this.toast = {
        show: true,
        message: message
      };
      setTimeout(() => {
        this.toast.show = false;
      }, 2000);
    },

    // 生成回复
    async generateReply() {
      const { selectedIdentity, otherWords, selectedWordCount, selectedScene } = this;
      
      // 检查是否输入了对方的话
      if (!otherWords.trim()) {
        this.showToast('请输入对方说的话');
        return;
      }
      
      // 检查是否选择了身份
      if (!selectedIdentity) {
        this.showToast('请选择对方身份');
        return;
      }
      
      // 检查是否选择了语气
      if (!selectedScene) {
        this.showToast('请选择语气');
        return;
      }
      
      // 检查是否选择了回复字数
      if (!selectedWordCount) {
        this.showToast('请选择回复字数');
        return;
      }
      
      // 显示加载状态
      this.loading = true;
      this.loadingText = '思考中';
      
      try {
        // 构建AI提示词
        const prompt = this.buildAIPrompt(selectedIdentity, otherWords, selectedWordCount, selectedScene);
        
        // 调用云函数
        const response = await this.callCloudFunction(prompt);
        
        if (response.success) {
          // 更新回复结果并显示弹窗
          this.replyResult = response.reply;
          this.showModal = true;
        } else {
          this.showToast(response.error || '生成失败，请重试');
        }
      } catch (error) {
        console.error('生成回复失败:', error);
        this.showToast('生成失败，请重试');
      } finally {
        // 隐藏加载状态
        this.loading = false;
      }
    },

    // 构建AI提示词
    buildAIPrompt(identity, words, wordCount, scene) {
      // 根据身份获取对应的称呼
      let identityName = '';
      switch (identity) {
        case 'unlimited':
          identityName = '不限身份';
          break;
        case 'superior':
          identityName = '领导';
          break;
        case 'customer':
          identityName = '客户';
          break;
        case 'teacher':
          identityName = '孩子的老师';
          break;
        case 'colleague':
          identityName = '同事';
          break;
        case 'friend':
          identityName = '朋友';
          break;
        case 'family':
          identityName = '亲戚';
          break;
        case 'lover':
          identityName = '恋人';
          break;
      }

      // 根据字数要求构建提示词
      let wordCountDesc = '';
      switch (wordCount) {
        case 'short':
          wordCountDesc = '简短，1-2句话';
          break;
        case 'medium':
          wordCountDesc = '中等长度，3-5句话';
          break;
        case 'long':
          wordCountDesc = '详细，5句话以上';
          break;
      }

      // 根据语气要求构建提示词
      let sceneDesc = '';
      switch (scene) {
        case 'general':
          sceneDesc = '正常风格';
          break;
        case 'close':
          sceneDesc = '亲和风格';
          break;
        case 'polite':
          sceneDesc = '礼貌风格';
          break;
        case 'humorous':
          sceneDesc = '幽默风格';
          break;
        case 'praise':
          sceneDesc = '互夸风格';
          break;
      }

      return `请分析以下对话并生成高情商回复：
- 对方身份：${identityName}
- 对方的话："${words}"
- 回复字数要求：${wordCountDesc}
- 回复语气风格：${sceneDesc}

请先分析对方话语中的情绪和语气，然后根据对方身份和分析结果，生成符合场景的高情商回复。回复要自然流畅，体现高情商，不要包含分析过程。`;
    },

    // 调用云函数
    async callCloudFunction(prompt) {
      try {
        // 检查是否在微信小程序环境中
        if (typeof window !== 'undefined' && window.wx) {
          // 微信小程序环境，使用wx.cloud.callFunction
          return new Promise((resolve) => {
            window.wx.cloud.callFunction({
              name: 'generateReply',
              data: {
                prompt: prompt,
                history: []
              },
              success: (res) => {
                resolve(res.result);
              },
              fail: (err) => {
                console.error('云函数调用失败:', err);
                resolve({
                  success: false,
                  error: '调用失败，请重试'
                });
              }
            });
          });
        } else {
          // 普通H5环境，直接调用云函数HTTP接口
          // 这里需要配置云函数的HTTP触发器
          const response = await fetch('/cloudfunctions/generateReply', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              prompt: prompt,
              history: []
            })
          });
          
          if (!response.ok) {
            return {
              success: false,
              error: `HTTP error! status: ${response.status}`
            };
          }
          
          return await response.json();
        }
      } catch (error) {
        return {
          success: false,
          error: error.message || 'An unknown error occurred'
        };
      }
    },

    // 复制回复内容
    async copyReply() {
      const { replyResult } = this;
      
      if (!replyResult) return;
      
      try {
        await navigator.clipboard.writeText(replyResult);
        this.showToast('复制成功');
      } catch (err) {
        // 降级方案：创建临时文本区域
        const textArea = document.createElement('textarea');
        textArea.value = replyResult;
        textArea.style.position = 'fixed';
        textArea.style.left = '-9999px';
        document.body.appendChild(textArea);
        textArea.select();
        
        try {
          document.execCommand('copy');
          this.showToast('复制成功');
        } catch (e) {
          this.showToast('复制失败');
        }
        
        document.body.removeChild(textArea);
      }
    },
    
    // 关闭弹窗
    closeModal() {
      this.showModal = false;
      this.replyResult = '';
      this.selectedIdentity = 'unlimited';
      this.otherWords = '';
      this.selectedWordCount = 'short';
      this.selectedScene = 'general';
      this.canGenerate = false;
    }
  }
});