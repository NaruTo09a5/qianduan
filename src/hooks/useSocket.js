import { ref, onMounted, onUnmounted } from 'vue';

/**
 * WebSocket钩子，用于实现实时数据更新
 * @param {Object} options - 配置选项
 * @param {string} options.url - WebSocket服务器地址
 * @param {Array} options.initialData - 初始数据数组
 * @returns {Object} 包含实时数据、连接状态和WebSocket实例
 */
export const useSocket = (options = {}) => {
  const {
    url = 'ws://localhost:8990/ws', // 默认WebSocket服务器地址
    initialData = []
  } = options;

  const isConnected = ref(false);
  const realTimeData = ref([...initialData]);
  const socket = ref(null);
  const retryCount = ref(0);
  const maxRetries = 5;

  // WebSocket连接成功处理
  const handleOpen = () => {
    console.log('WebSocket连接成功');
    isConnected.value = true;
  };

  // WebSocket接收消息处理
  const handleMessage = (event) => {
    try {
      const data = JSON.parse(event.data);
      console.log('收到WebSocket消息:', data);
      
      // 根据消息类型处理数据
      switch (data.type) {
        case 'resident_update':
          // 更新老人列表数据
          updateResidentData(data.payload);
          break;
        case 'health_update':
          // 更新健康数据
          updateHealthData(data.payload);
          break;
        case 'location_update':
          // 更新位置数据
          updateLocationData(data.payload);
          break;
        case 'alert':
          // 处理告警信息
          handleAlert(data.payload);
          break;
        default:
          console.log('未知消息类型:', data.type);
      }
    } catch (error) {
      console.error('解析WebSocket消息失败:', error);
    }
  };

  // WebSocket连接关闭处理
  const handleClose = () => {
    console.log('WebSocket连接关闭');
    isConnected.value = false;
    // 尝试重新连接，但限制最大重试次数
    if (retryCount.value < maxRetries) {
      retryCount.value++;
      console.log(`尝试重新连接 (${retryCount.value}/${maxRetries})...`);
      setTimeout(connect, 3000);
    } else {
      console.warn('已达到最大重试次数，停止尝试连接WebSocket');
    }
  };

  // WebSocket连接错误处理
  const handleError = (error) => {
    console.warn('WebSocket连接错误:', error.message || '未知错误');
    isConnected.value = false;
  };

  // 更新老人列表数据
  const updateResidentData = (payload) => {
    if (Array.isArray(payload)) {
      // 全量更新
      realTimeData.value = payload;
    } else if (payload.id) {
      // 单条数据更新
      const index = realTimeData.value.findIndex(item => item.id === payload.id);
      if (index !== -1) {
        realTimeData.value[index] = payload;
      } else {
        // 新增数据
        realTimeData.value.push(payload);
      }
    }
  };

  // 更新健康数据
  const updateHealthData = (payload) => {
    const index = realTimeData.value.findIndex(item => item.id === payload.residentId);
    if (index !== -1) {
      realTimeData.value[index].latestHealth = payload.healthData;
    }
  };

  // 更新位置数据
  const updateLocationData = (payload) => {
    const index = realTimeData.value.findIndex(item => item.id === payload.residentId);
    if (index !== -1) {
      realTimeData.value[index].location = payload.location;
    }
  };

  // 处理告警信息
  const handleAlert = (payload) => {
    console.log('收到告警:', payload);
    // 可以在这里触发告警提示
  };

  // 连接WebSocket
  const connect = () => {
    try {
      // 关闭现有连接
      if (socket.value) {
        socket.value.close();
      }
      
      // 创建新的WebSocket连接
      socket.value = new WebSocket(url);
      socket.value.onopen = () => {
        retryCount.value = 0; // 连接成功，重置重试计数器
        handleOpen();
      };
      socket.value.onmessage = handleMessage;
      socket.value.onclose = handleClose;
      socket.value.onerror = handleError;
    } catch (error) {
      console.error('WebSocket连接失败:', error);
      isConnected.value = false;
      // 尝试重新连接，但限制最大重试次数
      if (retryCount.value < maxRetries) {
        retryCount.value++;
        console.log(`尝试重新连接 (${retryCount.value}/${maxRetries})...`);
        setTimeout(connect, 3000);
      } else {
        console.warn('已达到最大重试次数，停止尝试连接WebSocket');
      }
    }
  };

  // 断开连接
  const disconnect = () => {
    if (socket.value) {
      socket.value.close();
      socket.value = null;
    }
    isConnected.value = false;
  };

  // 发送消息
  const sendMessage = (message) => {
    if (!isConnected.value || !socket.value) {
      console.warn('WebSocket not connected');
      return Promise.reject(new Error('WebSocket not connected'));
    }
    
    return new Promise((resolve, reject) => {
      try {
        socket.value.send(JSON.stringify(message));
        resolve({ success: true });
      } catch (error) {
        reject(error);
      }
    });
  };

  // 初始化连接
  onMounted(() => {
    connect();
  });

  // 组件卸载时断开连接
  onUnmounted(() => {
    disconnect();
  });

  return {
    isConnected,
    realTimeData,
    socket,
    connect,
    disconnect,
    sendMessage
  };
};

/**
 * 用于单条数据的实时更新钩子
 * @param {Object} options - 配置选项
 * @param {string} options.url - WebSocket服务器地址
 * @param {Object} options.initialData - 初始数据
 * @returns {Object} 包含实时数据和连接状态
 */
export const useSingleSocketData = (options = {}) => {
  const {
    url = 'ws://localhost:8990/ws',
    initialData = {}
  } = options;

  const isConnected = ref(false);
  const data = ref({ ...initialData });
  const socket = ref(null);
  const retryCount = ref(0);
  const maxRetries = 5;

  // WebSocket连接成功处理
  const handleOpen = () => {
    console.log('WebSocket连接成功');
    isConnected.value = true;
  };

  // WebSocket接收消息处理
  const handleMessage = (event) => {
    try {
      const message = JSON.parse(event.data);
      console.log('收到WebSocket消息:', message);
      
      // 根据消息类型处理数据
      if (message.type === 'single_data_update' && message.payload.id === data.value.id) {
        data.value = { ...data.value, ...message.payload };
      }
    } catch (error) {
      console.error('解析WebSocket消息失败:', error);
    }
  };

  // WebSocket连接关闭处理
  const handleClose = () => {
    console.log('WebSocket连接关闭');
    isConnected.value = false;
    // 尝试重新连接，但限制最大重试次数
    if (retryCount.value < maxRetries) {
      retryCount.value++;
      console.log(`尝试重新连接 (${retryCount.value}/${maxRetries})...`);
      setTimeout(connect, 3000);
    } else {
      console.warn('已达到最大重试次数，停止尝试连接WebSocket');
    }
  };

  // WebSocket连接错误处理
  const handleError = (error) => {
    console.error('WebSocket连接错误:', error);
    isConnected.value = false;
  };

  // 连接WebSocket
  const connect = () => {
    try {
      // 关闭现有连接
      if (socket.value) {
        socket.value.close();
      }
      
      // 创建新的WebSocket连接
      socket.value = new WebSocket(url);
      socket.value.onopen = () => {
        retryCount.value = 0; // 连接成功，重置重试计数器
        handleOpen();
      };
      socket.value.onmessage = handleMessage;
      socket.value.onclose = handleClose;
      socket.value.onerror = handleError;
    } catch (error) {
      console.error('WebSocket连接失败:', error);
      isConnected.value = false;
      // 尝试重新连接，但限制最大重试次数
      if (retryCount.value < maxRetries) {
        retryCount.value++;
        console.log(`尝试重新连接 (${retryCount.value}/${maxRetries})...`);
        setTimeout(connect, 3000);
      } else {
        console.warn('已达到最大重试次数，停止尝试连接WebSocket');
      }
    }
  };

  // 断开连接
  const disconnect = () => {
    if (socket.value) {
      socket.value.close();
      socket.value = null;
    }
    isConnected.value = false;
  };

  // 初始化连接
  onMounted(() => {
    connect();
  });

  // 组件卸载时断开连接
  onUnmounted(() => {
    disconnect();
  });

  return {
    isConnected,
    data,
    socket,
    connect,
    disconnect
  };
};
