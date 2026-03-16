<template>
  <div class="app">
    <!-- 头部 -->
    <div class="header">
      <div class="logo">🏆 职场打分王</div>
      <div class="slogan">你的工作值几分？</div>
    </div>

    <!-- 今日之星 -->
    <div class="today-star" v-if="todayStar" @click="goUser(todayStar.id)">
      <div class="star-label">🌟 今日之星</div>
      <div class="star-avatar">{{ todayStar.name[0] }}</div>
      <div class="star-info">
        <div class="star-name">{{ todayStar.name }}</div>
        <div class="star-score">今日 +{{ todayStar.today_score }} 分</div>
      </div>
    </div>

    <!-- 标签页 -->
    <van-tabs v-model:active="activeTab" class="tabs">
      <van-tab title="排行榜" name="leaderboard">
        <div class="leaderboard">
          <div 
            v-for="(user, index) in leaderboard" 
            :key="user.id" 
            class="rank-item"
            :class="{ 'top-three': index < 3 }"
            @click="goUser(user.id)"
          >
            <div class="rank-num" :class="'rank-' + (index + 1)">
              {{ index + 1 }}
            </div>
            <van-avatar class="rank-avatar" size="48">
              {{ user.name[0] }}
            </van-avatar>
            <div class="rank-info">
              <div class="rank-name">{{ user.name }}</div>
              <van-tag :color="user.rankColor" size="small">
                {{ user.rankEmoji }} {{ user.rank }}
              </van-tag>
            </div>
            <div class="rank-score">
              <div class="score-num">{{ user.total_score }}</div>
              <div class="score-label">总分</div>
            </div>
          </div>
          <van-empty v-if="leaderboard.length === 0" description="暂无数据" />
        </div>
      </van-tab>

      <van-tab title="打分" name="score">
        <div class="score-page">
          <div class="score-header">
            <div class="remain">
              今日剩余 <span class="count">{{ dailyLimit }}</span> 次打分机会
            </div>
          </div>

          <!-- 选择打分对象 -->
          <div class="select-target" v-if="!selectedUser && dailyLimit > 0">
            <div class="section-title">👇 选择要给谁打分</div>
            <div class="user-list">
              <div 
                v-for="user in users" 
                :key="user.id" 
                class="user-item"
                @click="selectUser(user)"
              >
                <van-avatar size="48">{{ user.name[0] }}</van-avatar>
                <div class="user-name">{{ user.name }}</div>
              </div>
            </div>
          </div>

          <!-- 打分表单 -->
          <div class="score-form" v-if="selectedUser">
            <div class="form-header">
              <van-avatar size="64" class="target-avatar">{{ selectedUser.name[0] }}</van-avatar>
              <div class="target-name">{{ selectedUser.name }}</div>
              <van-button size="small" @click="selectedUser = null">换一个人</van-button>
            </div>

            <div class="score-items">
              <div class="score-item" v-for="(item, index) in scoreItems" :key="index">
                <div class="score-label">
                  <span class="label-icon">{{ item.icon }}</span>
                  {{ item.label }}
                </div>
                <div class="slider-wrapper">
                  <van-slider 
                    v-model="scores[index]" 
                    :min="0" 
                    :max="20" 
                    :step="1"
                    :bar-height="8"
                    active-color="#667eea"
                  />
                  <span class="score-value">{{ scores[index] }}</span>
                </div>
              </div>
            </div>

            <div class="comment-section">
              <div class="section-title">💬 送TA一句评语（可选）</div>
              <van-field
                v-model="comment"
                type="textarea"
                placeholder="例如：代码写得真棒！"
                :maxlength="50"
                show-word-limit
              />
            </div>

            <van-button 
              type="primary" 
              size="large" 
              round 
              block
              :loading="submitting"
              @click="submitScore"
            >
              确认打分
            </van-button>
          </div>

          <!-- 用完次数 -->
          <div class="limit-used" v-if="dailyLimit <= 0">
            <div class="limit-icon">😢</div>
            <div class="limit-text">今日打分次数已用完</div>
            <div class="limit-hint">明天再来吧~</div>
          </div>
        </div>
      </van-tab>

      <van-tab title="毒舌" name="comments">
        <div class="comments-page">
          <div class="section-title">💬 精选评语</div>
          <div class="comment-list">
            <div 
              v-for="(c, index) in topComments" 
              :key="index" 
              class="comment-item"
            >
              <div class="comment-target">给 {{ c.target_name }}</div>
              <div class="comment-text">"{{ c.comment }}"</div>
            </div>
          </div>
          <van-empty v-if="topComments.length === 0" description="暂无评语" />
        </div>
      </van-tab>

      <van-tab title="我的" name="me">
        <div class="me-page" v-if="currentUser">
          <div class="profile-card">
            <van-avatar size="80" class="profile-avatar">{{ currentUser.name[0] }}</van-avatar>
            <div class="profile-name">{{ currentUser.name }}</div>
            <van-tag :color="currentUser.rankColor" size="large">
              {{ currentUser.rankEmoji }} {{ currentUser.rank }}
            </van-tag>
          </div>

          <div class="stats-grid">
            <div class="stat-item">
              <div class="stat-num">{{ currentUser.total_score }}</div>
              <div class="stat-label">总得分</div>
            </div>
            <div class="stat-item">
              <div class="stat-num">{{ currentUser.avg_score }}</div>
              <div class="stat-label">平均分</div>
            </div>
            <div class="stat-item">
              <div class="stat-num">{{ currentUser.score_count }}</div>
              <div class="stat-label">被评次数</div>
            </div>
          </div>

          <div class="my-comments" v-if="comments.length > 0">
            <div class="section-title">📝 收到的评语</div>
            <div class="comment-list">
              <div v-for="(c, index) in comments" :key="index" class="comment-item">
                <div class="comment-text">"{{ c.comment }}"</div>
              </div>
            </div>
          </div>
        </div>

        <!-- 登录 -->
        <div class="login-page" v-else>
          <div class="login-card">
            <div class="login-title">欢迎来到职场打分王</div>
            <van-field v-model="loginName" placeholder="请输入你的名字" />
            <van-button type="primary" block round @click="login">开始打分</van-button>
          </div>
        </div>
      </van-tab>
    </van-tabs>

    <!-- 用户详情弹窗 -->
    <van-popup v-model:show="showUserPopup" position="bottom" round>
      <div class="user-popup" v-if="viewUser">
        <div class="popup-header">
          <van-avatar size="80">{{ viewUser.name[0] }}</van-avatar>
          <div class="popup-name">{{ viewUser.name }}</div>
          <van-tag :color="viewUser.rankColor" size="medium">
            {{ viewUser.rankEmoji }} {{ viewUser.rank }}
          </van-tag>
        </div>

        <div class="popup-stats">
          <div class="stat-item">
            <div class="stat-num">{{ viewUser.total_score }}</div>
            <div class="stat-label">总得分</div>
          </div>
          <div class="stat-item">
            <div class="stat-num">{{ viewUser.avg_score }}</div>
            <div class="stat-label">平均分</div>
          </div>
          <div class="stat-item">
            <div class="stat-num">{{ viewUser.score_count }}</div>
            <div class="stat-label">被评次数</div>
          </div>
        </div>
      </div>
    </van-popup>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { showToast, showNotify } from 'vant'

const API = '/api'

const activeTab = ref('leaderboard')
const leaderboard = ref([])
const todayStar = ref(null)
const users = ref([])
const topComments = ref([])
const currentUser = ref(null)
const viewUser = ref(null)
const showUserPopup = ref(false)
const dailyLimit = ref(3)
const selectedUser = ref(null)
const submitting = ref(false)
const loginName = ref('')

const scoreItems = [
  { label: '工作量', icon: '📊' },
  { label: '质量', icon: '✨' },
  { label: '协作', icon: '🤝' },
  { label: '成长', icon: '📈' },
  { label: '态度', icon: '💪' }
]

const scores = ref([10, 10, 10, 10, 10])
const comment = ref('')

// 加载排行榜
const loadLeaderboard = async () => {
  try {
    const res = await fetch(`${API}/leaderboard`)
    const data = await res.json()
    leaderboard.value = data.leaderboard
  } catch (e) {
    console.error(e)
  }
}

// 加载今日之星
const loadTodayStar = async () => {
  try {
    const res = await fetch(`${API}/today-star`)
    const data = await res.json()
    todayStar.value = data.todayStar
  } catch (e) {
    console.error(e)
  }
}

// 加载用户列表
const loadUsers = async () => {
  try {
    const res = await fetch(`${API}/users`)
    const data = await res.json()
    users.value = data.users.filter(u => u.id !== currentUser.value?.id)
  } catch (e) {
    console.error(e)
  }
}

// 加载精选评语
const loadTopComments = async () => {
  try {
    const res = await fetch(`${API}/top-comments`)
    const data = await res.json()
    topComments.value = data.comments
  } catch (e) {
    console.error(e)
  }
}

// 加载每日限制
const loadDailyLimit = async () => {
  if (!currentUser.value) return
  try {
    const res = await fetch(`${API}/daily-limit/${currentUser.value.id}`)
    const data = await res.json()
    dailyLimit.value = data.scores_remaining
  } catch (e) {
    console.error(e)
  }
}

// 选择打分用户
const selectUser = (user) => {
  selectedUser.value = user
  scores.value = [10, 10, 10, 10, 10]
  comment.value = ''
}

// 提交打分
const submitScore = async () => {
  if (!currentUser.value) {
    showToast('请先登录')
    activeTab.value = 'me'
    return
  }

  submitting.value = true
  try {
    const res = await fetch(`${API}/scores`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        targetUserId: selectedUser.value.id,
        scorerId: currentUser.value.id,
        workload: scores.value[0],
        quality: scores.value[1],
        collaboration: scores.value[2],
        growth: scores.value[3],
        attitude: scores.value[4],
        comment: comment.value
      })
    })
    const data = await res.json()
    
    if (res.ok) {
      showNotify({ type: 'success', message: '打分成功！' })
      selectedUser.value = null
      dailyLimit.value--
      loadLeaderboard()
      loadTodayStar()
      loadTopComments()
    } else {
      showToast(data.error || '打分失败')
    }
  } catch (e) {
    showToast('网络错误')
  }
  submitting.value = false
}

// 查看用户详情
const goUser = async (userId) => {
  try {
    const res = await fetch(`${API}/users/${userId}`)
    const data = await res.json()
    viewUser.value = data.user
    showUserPopup.value = true
  } catch (e) {
    console.error(e)
  }
}

// 登录
const login = async () => {
  if (!loginName.value.trim()) {
    showToast('请输入名字')
    return
  }
  
  try {
    const res = await fetch(`${API}/users`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: loginName.value.trim() })
    })
    const data = await res.json()
    currentUser.value = data.user
    localStorage.setItem('workScoreUser', JSON.stringify(data.user))
    
    loadDailyLimit()
    loadUsers()
    showNotify({ type: 'success', message: '欢迎加入！' })
  } catch (e) {
    showToast('登录失败')
  }
}

// 初始化
onMounted(async () => {
  // 检查登录
  const savedUser = localStorage.getItem('workScoreUser')
  if (savedUser) {
    currentUser.value = JSON.parse(savedUser)
  }
  
  // 加载数据
  await Promise.all([
    loadLeaderboard(),
    loadTodayStar(),
    loadUsers(),
    loadTopComments()
  ])
  
  if (currentUser.value) {
    await loadDailyLimit()
  }
})
</script>

<style>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  min-height: 100vh;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
}

.app {
  min-height: 100vh;
  padding-bottom: 80px;
}

/* 头部 */
.header {
  text-align: center;
  padding: 24px 20px 16px;
  color: white;
}

.logo {
  font-size: 28px;
  font-weight: 800;
  text-shadow: 0 2px 10px rgba(0,0,0,0.2);
}

.slogan {
  font-size: 14px;
  opacity: 0.9;
  margin-top: 4px;
}

/* 今日之星 */
.today-star {
  background: linear-gradient(135deg, #ffd700 0%, #ffb347 100%);
  margin: 0 16px 16px;
  border-radius: 16px;
  padding: 16px;
  display: flex;
  align-items: center;
  gap: 12px;
  cursor: pointer;
  box-shadow: 0 4px 20px rgba(255, 215, 0, 0.4);
}

.star-label {
  font-size: 12px;
  color: #8B4513;
  font-weight: 600;
}

.star-avatar {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  background: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  font-weight: bold;
  color: #8B4513;
}

.star-info {
  flex: 1;
}

.star-name {
  font-size: 18px;
  font-weight: bold;
  color: #8B4513;
}

.star-score {
  font-size: 14px;
  color: #8B4513;
  opacity: 0.8;
}

/* 标签页 */
.tabs {
  background: white;
  border-radius: 24px 24px 0 0;
  min-height: calc(100vh - 200px);
}

.tabs .van-tabs__nav {
  background: white;
}

.van-tab {
  font-weight: 500;
}

/* 排行榜 */
.leaderboard {
  padding: 16px;
}

.rank-item {
  background: white;
  border-radius: 12px;
  padding: 12px;
  margin-bottom: 8px;
  display: flex;
  align-items: center;
  gap: 12px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.06);
  cursor: pointer;
  transition: transform 0.2s;
}

.rank-item:active {
  transform: scale(0.98);
}

.rank-item.top-three {
  background: linear-gradient(135deg, #fff5f5 0%, #fff 100%);
  border: 2px solid #ffd700;
}

.rank-num {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: #f0f0f0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: bold;
  font-size: 14px;
}

.rank-num.rank-1 {
  background: linear-gradient(135deg, #ffd700 0%, #ffb347 100%);
  color: white;
}

.rank-num.rank-2 {
  background: linear-gradient(135deg, #c0c0c0 0%, #e8e8e8 100%);
  color: white;
}

.rank-num.rank-3 {
  background: linear-gradient(135deg, #cd7f32 0%, #daa06d 100%);
  color: white;
}

.rank-avatar {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  font-weight: bold;
}

.rank-info {
  flex: 1;
}

.rank-name {
  font-size: 16px;
  font-weight: 600;
  margin-bottom: 4px;
}

.rank-score {
  text-align: right;
}

.score-num {
  font-size: 24px;
  font-weight: bold;
  color: #667eea;
}

.score-label {
  font-size: 12px;
  color: #999;
}

/* 打分页 */
.score-page {
  padding: 16px;
}

.score-header {
  text-align: center;
  margin-bottom: 20px;
}

.remain {
  font-size: 16px;
  color: #666;
}

.remain .count {
  color: #667eea;
  font-weight: bold;
  font-size: 20px;
}

.section-title {
  font-size: 16px;
  font-weight: 600;
  margin-bottom: 12px;
  color: #333;
}

.user-list {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
}

.user-item {
  text-align: center;
  cursor: pointer;
  padding: 12px;
  border-radius: 12px;
  background: #f8f8f8;
  transition: all 0.2s;
}

.user-item:active {
  background: #e8e8e8;
}

.user-item .van-avatar {
  margin: 0 auto 8px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.user-name {
  font-size: 12px;
  color: #333;
}

/* 打分表单 */
.score-form {
  background: white;
  border-radius: 16px;
  padding: 20px;
  box-shadow: 0 4px 20px rgba(0,0,0,0.1);
}

.form-header {
  text-align: center;
  margin-bottom: 24px;
}

.target-avatar {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  font-size: 28px;
  font-weight: bold;
  margin: 0 auto 12px;
}

.target-name {
  font-size: 20px;
  font-weight: 600;
  margin-bottom: 8px;
}

.score-items {
  margin-bottom: 20px;
}

.score-item {
  margin-bottom: 20px;
}

.score-label {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
  font-weight: 500;
}

.label-icon {
  font-size: 18px;
}

.slider-wrapper {
  display: flex;
  align-items: center;
  gap: 12px;
}

.slider-wrapper .van-slider {
  flex: 1;
}

.score-value {
  width: 40px;
  text-align: center;
  font-size: 20px;
  font-weight: bold;
  color: #667eea;
}

.comment-section {
  margin-bottom: 20px;
}

.limit-used {
  text-align: center;
  padding: 60px 20px;
}

.limit-icon {
  font-size: 64px;
  margin-bottom: 16px;
}

.limit-text {
  font-size: 18px;
  font-weight: 600;
  color: #333;
}

.limit-hint {
  font-size: 14px;
  color: #999;
  margin-top: 8px;
}

/* 评语页 */
.comments-page {
  padding: 16px;
}

.comment-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.comment-item {
  background: #fff5f5;
  border-radius: 12px;
  padding: 16px;
}

.comment-target {
  font-size: 12px;
  color: #999;
  margin-bottom: 8px;
}

.comment-text {
  font-size: 16px;
  color: #333;
  font-style: italic;
}

/* 我的页面 */
.me-page {
  padding: 16px;
}

.profile-card {
  text-align: center;
  padding: 32px;
  background: white;
  border-radius: 16px;
  box-shadow: 0 4px 20px rgba(0,0,0,0.1);
  margin-bottom: 16px;
}

.profile-avatar {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  font-size: 32px;
  font-weight: bold;
  margin: 0 auto 16px;
}

.profile-name {
  font-size: 24px;
  font-weight: bold;
  margin-bottom: 12px;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
  margin-bottom: 16px;
}

.stat-item {
  background: white;
  border-radius: 12px;
  padding: 20px;
  text-align: center;
}

.stat-item .stat-num {
  font-size: 28px;
  font-weight: bold;
  color: #667eea;
}

.stat-item .stat-label {
  font-size: 12px;
  color: #999;
  margin-top: 4px;
}

.my-comments {
  background: white;
  border-radius: 16px;
  padding: 16px;
}

/* 登录 */
.login-page {
  padding: 40px 20px;
}

.login-card {
  background: white;
  border-radius: 16px;
  padding: 32px;
  box-shadow: 0 4px 20px rgba(0,0,0,0.1);
}

.login-title {
  font-size: 20px;
  font-weight: bold;
  text-align: center;
  margin-bottom: 24px;
}

.login-card .van-field {
  margin-bottom: 16px;
}

/* 用户详情弹窗 */
.user-popup {
  padding: 32px 24px;
}

.popup-header {
  text-align: center;
  margin-bottom: 24px;
}

.popup-header .van-avatar {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  font-size: 32px;
  font-weight: bold;
  margin: 0 auto 12px;
}

.popup-name {
  font-size: 24px;
  font-weight: bold;
  margin-bottom: 8px;
}

.popup-stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
}

.popup-stats .stat-item {
  background: #f8f8f8;
}
</style>
