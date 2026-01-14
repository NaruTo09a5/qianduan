<template>
  <div class="gauge-chart-container">
    <div ref="chartRef" class="chart"></div>
    <div class="chart-info">
      <div class="info-value">{{ formatValue(value) }}</div>
      <div class="info-unit">{{ unit }}</div>
      <div class="info-status" :class="statusClass">{{ statusText }}</div>
      <div class="info-label">{{ label }}</div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, watch, onUnmounted, computed } from 'vue';
import * as echarts from 'echarts';

const props = defineProps({
  value: {
    type: Number,
    required: true
  },
  label: {
    type: String,
    default: ''
  },
  min: {
    type: Number,
    default: 0
  },
  max: {
    type: Number,
    default: 100
  },
  unit: {
    type: String,
    default: ''
  },
  color: {
    type: Array,
    default: () => ['#06D6A0', '#FFD166', '#EF476F']
  },
  normalRange: {
    type: Array,
    default: null
  },
  warningRange: {
    type: Array,
    default: null
  },
  dangerRange: {
    type: Array,
    default: null
  }
});

const chartRef = ref(null);
let chartInstance = null;

// 计算健康状态
const healthStatus = computed(() => {
  // 使用默认范围或根据指标类型自动计算
  let normalRange = props.normalRange;
  let warningRange = props.warningRange;
  let dangerRange = props.dangerRange;
  
  // 如果没有提供范围，根据指标类型自动计算
  if (!normalRange) {
    // 根据不同指标类型设置默认范围
    switch (props.label) {
      case '血氧':
        normalRange = [95, 100];
        warningRange = [90, 95];
        dangerRange = [70, 90];
        break;
      case '体温':
        normalRange = [36.0, 37.2];
        warningRange = [37.2, 38.0];
        dangerRange = [38.0, 40.0];
        break;
      case '收缩压':
        normalRange = [90, 140];
        warningRange = [140, 160];
        dangerRange = [160, 200];
        break;
      case '舒张压':
        normalRange = [60, 90];
        warningRange = [90, 100];
        dangerRange = [100, 130];
        break;
      case '血糖':
        normalRange = [3.9, 6.1];
        warningRange = [6.1, 7.8];
        dangerRange = [7.8, 15];
        break;
      case '心率':
        normalRange = [60, 100];
        warningRange = [100, 120];
        dangerRange = [120, 150];
        break;
      default:
        // 默认范围设置
        const range = props.max - props.min;
        normalRange = [props.min + range * 0.2, props.max - range * 0.2];
        warningRange = [props.min + range * 0.1, props.min + range * 0.2];
        dangerRange = [props.min, props.min + range * 0.1];
    }
  }
  
  if (props.value >= dangerRange[0]) {
    return { text: '高危', color: '#EF476F', bgColor: 'rgba(239, 71, 95, 0.1)', level: 3 };
  } else if (props.value >= warningRange[0]) {
    return { text: '警告', color: '#FFD166', bgColor: 'rgba(255, 209, 102, 0.1)', level: 2 };
  } else if (props.value >= normalRange[0] && props.value <= normalRange[1]) {
    return { text: '正常', color: '#06D6A0', bgColor: 'rgba(6, 214, 160, 0.1)', level: 1 };
  } else {
    return { text: '偏低', color: '#EF476F', bgColor: 'rgba(239, 71, 95, 0.1)', level: 3 };
  }
});

// 计算状态文本和样式
const statusText = computed(() => healthStatus.value.text);
const statusClass = computed(() => `status-${healthStatus.value.level}`);

const formatValue = (val) => {
  if (typeof val === 'number') {
    // 根据指标类型调整小数位数
    if (props.label === '体温' || props.label === '血糖') {
      return val.toFixed(1);
    } else if (props.label === '血氧') {
      return val.toFixed(0);
    }
    return val.toFixed(0);
  }
  return val;
};

const initChart = () => {
  if (chartRef.value) {
    chartInstance = echarts.init(chartRef.value);
    updateChart();
  }
};

const updateChart = () => {
  if (!chartInstance) return;

  const status = healthStatus.value;
  
  // 计算颜色分段比例
  const totalRange = props.max - props.min;
  const colorStops = [
    [0, '#EF476F'],   // 危险-红色
    [0.4, '#FFD166'], // 警告-黄色
    [0.7, '#06D6A0'], // 正常-绿色
    [1, '#06D6A0']    // 正常-绿色
  ];

  const option = {
    series: [
      {
        type: 'gauge',
        startAngle: 180,
        endAngle: 0,
        radius: '90%',
        center: ['50%', '50%'],
        min: props.min,
        max: props.max,
        splitNumber: 6,
        axisLine: {
          lineStyle: {
            width: 18,
            color: colorStops,
            shadowBlur: 10,
            shadowColor: 'rgba(0, 0, 0, 0.2)'
          }
        },
        pointer: {
          length: '85%',
          width: 6,
          itemStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
              { offset: 0, color: '#FFE7C5' },
              { offset: 1, color: '#FFA500' }
            ]),
            shadowBlur: 10,
            shadowColor: 'rgba(255, 165, 0, 0.3)'
          }
        },
        axisTick: {
          length: 8,
          lineStyle: {
            color: 'auto',
            width: 1
          }
        },
        splitLine: {
          length: 15,
          lineStyle: {
            color: 'auto',
            width: 3
          }
        },
        axisLabel: {
          color: '#4A5568',
          fontSize: 12,
          distance: -45,
          formatter: function (value) {
            if (value === props.min || value === props.max) {
              return '';
            }
            // 根据指标类型格式化刻度值
            if (props.label === '体温' || props.label === '血糖') {
              return value.toFixed(1);
            }
            return value.toFixed(0);
          }
        },
        detail: {
          show: false
        },
        data: [
          {
            value: props.value,
            name: props.label,
            itemStyle: {
              color: status.color
            }
          }
        ],
        emphasis: {
          itemStyle: {
            shadowBlur: 20,
            shadowColor: status.color + '80'
          }
        },
        animationDuration: 1500,
        animationEasing: 'elasticOut'
      }
    ]
  };

  chartInstance.setOption(option, true);
};

const handleResize = () => {
  chartInstance?.resize();
};

watch(() => props.value, () => {
  updateChart();
});

watch(() => [props.min, props.max, props.color, props.label, props.unit, props.normalRange, props.warningRange, props.dangerRange], () => {
  updateChart();
}, { deep: true });

onMounted(() => {
  initChart();
  window.addEventListener('resize', handleResize);
});

onUnmounted(() => {
  window.removeEventListener('resize', handleResize);
  chartInstance?.dispose();
});
</script>

<style scoped>
.gauge-chart-container {
  position: relative;
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;
  background: rgba(255, 255, 255, 0.95);
  border-radius: 12px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  padding: 20px 16px 30px;
  box-sizing: border-box;
  overflow: hidden;
}

.chart {
  width: 100%;
  height: 150px;
  min-height: 150px;
  margin-bottom: 10px;
}

.chart-info {
  text-align: center;
  margin-top: 10px;
  pointer-events: none;
  width: 100%;
  max-width: 200px;
  overflow: visible;
}

.info-value {
  font-size: 36px;
  font-weight: 700;
  color: #2D3748;
  margin-bottom: 4px;
  line-height: 1;
  overflow: visible;
  text-overflow: clip;
  white-space: nowrap;
  display: block;
}

.info-unit {
  font-size: 20px;
  color: #718096;
  margin-bottom: 8px;
  font-weight: 500;
  display: block;
}

.info-status {
  display: inline-block;
  padding: 4px 12px;
  border-radius: 16px;
  font-size: 12px;
  font-weight: 600;
  margin-bottom: 8px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  display: block;
}

.info-label {
  font-size: 14px;
  color: #4A5568;
  font-weight: 500;
  text-transform: capitalize;
  display: block;
}

.status-2 {
  background-color: rgba(255, 209, 102, 0.2);
  color: #FFD166;
}

.status-3 {
  background-color: rgba(239, 71, 95, 0.2);
  color: #EF476F;
}

.info-label {
  font-size: 14px;
  color: #4A5568;
  font-weight: 500;
  text-transform: capitalize;
}
</style>
