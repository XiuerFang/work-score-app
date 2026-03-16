const express = require('express');
const cors = require('cors');
const { v4: uuidv4 } = require('uuid');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3001;
const DATA_FILE = path.join(__dirname, 'data.json');

app.use(cors());
app.use(express.json());

// 内存数据存储
let data = {
  users: [],
  scores: [],
  dailyLimits: {}
};

// 加载数据
const loadData = () => {
  try {
    if (fs.existsSync(DATA_FILE)) {
      data = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    }
  } catch (e) {
    console.log('数据文件不存在，使用空数据');
  }
};

// 保存数据
const saveData = () => {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
};

// 初始化测试数据
const initTestData = () => {
  if (data.users.length === 0) {
    const names = ['张三', '李四', '王五', '赵六', '钱七', '孙八', '周九', '吴十'];
    data.users = names.map(name => ({
      id: uuidv4(),
      name,
      avatar: null,
      created_at: new Date().toISOString()
    }));
    saveData();
  }
};

loadData();
initTestData();

// 获取今日日期
const getToday = () => new Date().toISOString().split('T')[0];

// ============ API 接口 ============

// 获取排行榜
app.get('/api/leaderboard', (req, res) => {
  const users = data.users.map(user => {
    const userScores = data.scores.filter(s => s.target_user_id === user.id);
    const totalScore = userScores.reduce((sum, s) => sum + s.workload + s.quality + s.collaboration + s.growth + s.attitude, 0);
    const scoreCount = userScores.length;
    const avgScore = scoreCount > 0 ? (totalScore / scoreCount).toFixed(1) : 0;
    
    return {
      id: user.id,
      name: user.name,
      avatar: user.avatar,
      total_score: totalScore,
      score_count: scoreCount,
      avg_score: parseFloat(avgScore)
    };
  });

  // 排序
  users.sort((a, b) => b.total_score - a.total_score);

  // 添加段位
  const ranks = users.map((user, index) => {
    const score = user.total_score;
    let rank, rankEmoji, rankColor;
    
    if (score >= 86) { rank = '王者'; rankEmoji = '🚀'; rankColor = '#FFD700'; }
    else if (score >= 71) { rank = '铂金'; rankEmoji = '👑'; rankColor = '#E5E4E2'; }
    else if (score >= 51) { rank = '黄金'; rankEmoji = '💎'; rankColor = '#FFD700'; }
    else if (score >= 31) { rank = '白银'; rankEmoji = '⭐'; rankColor = '#C0C0C0'; }
    else { rank = '青铜'; rankEmoji = '🐣'; rankColor = '#CD7F32'; }

    return { ...user, rank, rankEmoji, rankColor, rankIndex: index + 1 };
  });

  res.json({ leaderboard: ranks });
});

// 获取今日之星
app.get('/api/today-star', (req, res) => {
  const today = getToday();
  const todayScores = data.scores.filter(s => s.created_at.startsWith(today));
  
  const userScores = {};
  todayScores.forEach(s => {
    if (!userScores[s.target_user_id]) {
      userScores[s.target_user_id] = { count: 0, score: 0 };
    }
    userScores[s.target_user_id].count++;
    userScores[s.target_user_id].score += s.workload + s.quality + s.collaboration + s.growth + s.attitude;
  });

  let maxScore = 0;
  let starId = null;
  Object.entries(userScores).forEach(([id, stats]) => {
    if (stats.score > maxScore) {
      maxScore = stats.score;
      starId = id;
    }
  });

  const todayStar = starId ? data.users.find(u => u.id === starId) : null;
  
  res.json({ 
    todayStar: todayStar ? {
      id: todayStar.id,
      name: todayStar.name,
      avatar: todayStar.avatar,
      today_scores: userScores[starId].count,
      today_score: userScores[starId].score
    } : null
  });
});

// 获取用户列表
app.get('/api/users', (req, res) => {
  const users = data.users.map(u => ({
    id: u.id,
    name: u.name,
    avatar: u.avatar
  }));
  res.json({ users });
});

// 创建用户
app.post('/api/users', (req, res) => {
  const { name, avatar } = req.body;
  
  // 检查是否已存在
  const existing = data.users.find(u => u.name === name);
  if (existing) {
    return res.json({ user: existing });
  }
  
  const user = {
    id: uuidv4(),
    name,
    avatar: avatar || null,
    created_at: new Date().toISOString()
  };
  
  data.users.push(user);
  saveData();
  
  res.json({ user });
});

// 获取用户信息
app.get('/api/users/:id', (req, res) => {
  const user = data.users.find(u => u.id === req.params.id);
  
  if (!user) {
    return res.status(404).json({ error: '用户不存在' });
  }

  const userScores = data.scores.filter(s => s.target_user_id === user.id);
  const totalScore = userScores.reduce((sum, s) => sum + s.workload + s.quality + s.collaboration + s.growth + s.attitude, 0);
  const scoreCount = userScores.length;
  const avgScore = scoreCount > 0 ? (totalScore / scoreCount).toFixed(1) : 0;

  const userData = {
    id: user.id,
    name: user.name,
    avatar: user.avatar,
    total_score: totalScore,
    score_count: scoreCount,
    avg_score: parseFloat(avgScore)
  };

  // 段位
  const score = userData.total_score;
  if (score >= 86) { userData.rank = '王者'; userData.rankEmoji = '🚀'; userData.rankColor = '#FFD700'; }
  else if (score >= 71) { userData.rank = '铂金'; userData.rankEmoji = '👑'; userData.rankColor = '#E5E4E2'; }
  else if (score >= 51) { userData.rank = '黄金'; userData.rankEmoji = '💎'; userData.rankColor = '#FFD700'; }
  else if (score >= 31) { userData.rank = '白银'; userData.rankEmoji = '⭐'; userData.rankColor = '#C0C0C0'; }
  else { userData.rank = '青铜'; userData.rankEmoji = '🐣'; userData.rankColor = '#CD7F32'; }

  // 评语
  const comments = data.scores
    .filter(s => s.target_user_id === user.id && s.comment && s.comment.trim())
    .map(s => ({ comment: s.comment, created_at: s.created_at }))
    .slice(0, 10);

  res.json({ user: userData, comments });
});

// 获取每日限制
app.get('/api/daily-limit/:userId', (req, res) => {
  const today = getToday();
  const key = `${req.userId}_${today}`;
  
  if (!data.dailyLimits[key]) {
    data.dailyLimits[key] = 3;
  }
  
  res.json({ scores_remaining: data.dailyLimits[key] });
});

// 打分
app.post('/api/scores', (req, res) => {
  const { targetUserId, scorerId, workload, quality, collaboration, growth, attitude, comment } = req.body;
  
  const today = getToday();
  const limitKey = `${scorerId}_${today}`;
  
  if (!data.dailyLimits[limitKey]) {
    data.dailyLimits[limitKey] = 3;
  }
  
  if (data.dailyLimits[limitKey] <= 0) {
    return res.status(400).json({ error: '今日打分次数已用完' });
  }

  const score = {
    id: uuidv4(),
    target_user_id: targetUserId,
    scorer_id: scorerId,
    workload,
    quality,
    collaboration,
    growth,
    attitude,
    comment: comment || '',
    created_at: new Date().toISOString()
  };
  
  data.scores.push(score);
  data.dailyLimits[limitKey]--;
  
  saveData();

  res.json({ success: true, message: '打分成功！' });
});

// 获取精选评语
app.get('/api/top-comments', (req, res) => {
  const comments = data.scores
    .filter(s => s.comment && s.comment.trim())
    .map(s => {
      const target = data.users.find(u => u.id === s.target_user_id);
      return {
        comment: s.comment,
        target_name: target ? target.name : '未知',
        created_at: s.created_at
      };
    })
    .sort(() => Math.random() - 0.5)
    .slice(0, 20);
  
  res.json({ comments });
});

app.listen(PORT, () => {
  console.log(`✅ 职场打分王后端服务: http://localhost:${PORT}`);
});
