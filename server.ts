import express from "express";
import path from "path";
import fs from "fs";
import multer from "multer";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";
import { createServer } from "http";
import { Server } from "socket.io";

dotenv.config();

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});
const PORT = 3000;

app.use(express.json());

// Ensure upload directory exists
const uploadDir = path.join(process.cwd(), "public", "uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + "-" + file.originalname);
  }
});

const upload = multer({ storage });

app.post("/api/upload", upload.single("file"), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: "No file uploaded" });
  }
  const fileUrl = `/uploads/${req.file.filename}`;
  res.json({ url: fileUrl, filename: req.file.originalname, size: (req.file.size / 1024 / 1024).toFixed(2) + " MB" });
});

// Gemini AI Setup
const ai = new GoogleGenAI({ 
  apiKey: process.env.GEMINI_API_KEY || "",
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

// Extended Mock Data Store
let STANDALONE_TESTS = [
  {
    id: "exam-final-1",
    title: "Итоговый экзамен: Основы безопасности",
    description: "Проверка знаний по всей программе подготовки.",
    status: "available",
    mode: "exam",
    category: "Экзамен",
    unionId: null,
    questions: [
      { 
        id: "q1",
        q: "Назовите номер службы спасения в РБ", 
        type: "input-text",
        options: ["101", "112"],
        correctAnswer: "112", // used for input evaluation
        correct: [0, 1] // indices for multiple choice if used
      },
      {
        id: "q2",
        q: "Выберите все первичные средства пожаротушения",
        type: "multiple-choice",
        options: ["Огнетушитель", "Песок", "Телевизор", "Кошма"],
        correct: [0, 1, 3]
      }
    ]
  },
  {
    id: "rally-prep-2024",
    title: "Подготовка к республиканскому слету",
    description: "Специальный комплекс тестов для подготовки к соревнованиям.",
    status: "available",
    mode: "exam",
    category: "Подготовка",
    questions: [
      {
        id: "rp1",
        q: "Вопрос подготовки к слету №1",
        type: "radio",
        options: ["Вариант 1", "Вариант 2", "Вариант 3"],
        correct: [0]
      }
    ]
  }
];

let EDUCATIONAL_BLOCKS = [
  {
    id: "fire-safety",
    title: "Пожарная безопасность",
    description: "Основы предотвращения пожаров и действия при их возникновении.",
    category: "Пожарная безопасность",
    status: "available", // available, draft, hidden
    unionId: null,
    lessons: [
      { 
        id: "l1", 
        title: "Виды огнетушителей", 
        status: "available",
        tests: [],
        model3d: "https://modelviewer.dev/shared-assets/models/Astronaut.glb",
        content: `
          <p class="text-justify mb-8">Огнетушитель — это переносное или передвижное устройство для тушения очагов пожара за счет выпуска запасенного огнетушащего вещества. Правильное использование этого инструмента может предотвратить катастрофические последствия на начальном этапе возгорания.</p>
          
          <h2 class="text-2xl font-bold mt-8 mb-4">Основные типы огнетушителей:</h2>
          <ul class="list-disc ml-6 mb-8">
            <li>
              <strong class="text-gray-900">Углекислотные (ОУ):</strong>
              <p>Предназначены для тушения веществ, горение которых не может происходить без доступа воздуха, а также электроустановок под напряжением до 1000В. Охлаждают зону горения и вытесняют кислород.</p>
            </li>
            <li>
              <strong class="text-gray-900">Порошковые (ОП):</strong>
              <p>Самый распространенный тип. Эффективны при тушении твердых веществ, жидких горючих материалов и газов. Создают плотный слой порошка, прерывающий химическую реакцию горения.</p>
            </li>
            <li>
              <strong class="text-gray-900">Воздушно-пенные (ОВП):</strong>
              <p>Используются для тушения твердых материалов (дерево, бумага) и горючих жидкостей. Категорически запрещено использовать для тушения электросетей.</p>
            </li>
          </ul>

          <div class="p-8 bg-blue-50 rounded-3xl border border-blue-100 mb-8">
            <h3 class="text-lg font-bold text-blue-800 mb-4">Правило ПАС:</h3>
            <ol class="list-decimal ml-6 space-y-2 text-gray-700">
              <li><strong>Проверить</strong> целостность и пломбу.</li>
              <li><strong>Активировать</strong> (выдернуть чеку).</li>
              <li><strong>Снаправить</strong> сопло на очаг возгорания с наветренной стороны.</li>
            </ol>
          </div>

          <div class="my-8">
            <a href="/library" class="inline-flex items-center gap-2 px-6 py-3 bg-gray-900 border border-gray-800 text-white rounded-xl text-xs font-bold no-underline hover:bg-black hover:scale-105 transition-all shadow-lg active:scale-95">Справочная литература</a>
          </div>
        ` 
      },
      { 
        id: "l2", 
        title: "Эвакуация при пожаре", 
        status: "available",
        tests: [],
        content: `
          <p>Правильная эвакуация — залог спасения жизни в условиях чрезвычайной ситуации. Скорость распространения дыма и ядовитых газов часто выше, чем скорость распространения открытого пламени.</p>
          
          <h3>Алгоритм действий при обнаружении пожара:</h3>
          <ul>
            <li><strong>Оповещение:</strong> Немедленно сообщите о пожаре по телефону 101 или 112.</li>
            <li><strong>Оценка:</strong> Если очаг небольшой, попытайтесь использовать первичные средства пожаротушения.</li>
            <li><strong>Эвакуация:</strong> Если потушить не удается, немедленно покиньте здание по эвакуационным путям.</li>
          </ul>

          <p>Меры предосторожности при движении в задымленной зоне:</p>
          <p>1. Двигайтесь вдоль стен, чтобы не потерять ориентацию по время эвакуации по коридорам.</p>
          <p>2. Пригнитесь как можно ниже к полу — там концентрация кислорода выше, а температура ниже.</p>
          <p>3. Используйте влажную ткань для защиты органов дыхания (рот и нос).</p>
          <p>4. Перед тем как открыть любую дверь, проверьте её температуру тыльной состоянием ладони.</p>
          
          <p>Помните, что лифты использовать во время пожара строго запрещено!</p>
        ` 
      }
    ],
    tests: [
      { 
        id: "t1", 
        title: "Первичные средства пожаротушения", 
        mode: "learning", // learning, exam
        status: "available",
        questions: [
          { 
            id: "q_p1",
            q: "Какой огнетушитель подходит для тушения электроустановок?", 
            type: "choice",
            options: ["Водный", "Углекислотный", "Химический пенный"], 
            correct: 1,
            recommendation: "Для тушения электроустановок используйте ОУ, так как углекислота не проводит ток."
          },
          { 
            id: "q_p2",
            q: "Какого цвета корпус огнетушителя в РБ?", 
            type: "choice",
            options: ["Синий", "Красный", "Белый"], 
            correct: 1 
          }
        ]
      }
    ]
  }
];

let LIBRARY_ITEMS = [
  { id: "1", title: "Основы пожарной безопасности", type: "book", category: "Литература", desc: "Главный учебный материал для юных спасателей.", unionId: null },
  { id: "2", title: "Техника СЛР: Видеоурок", type: "video", category: "Видео", desc: "Пошаговая инструкция проведения реанимации.", unionId: null },
];

let LIBRARY_CATEGORIES = ["Все", "Литература", "Видео", "Нормативы", "История"];
let METHODICAL_CATEGORIES = ["Законодательство", "Педагогика", "Планы", "Документы"];

let METHODICAL_BLOCKS = [
  {
    id: "m1",
    title: "Нормативно-правовая база",
    description: "Законы, постановления и регламентирующие документы деятельности ЮСП.",
    category: "Законодательство",
    unionId: null,
    materials: [
      { id: "mat1", title: "Положение о клубе ЮСП", type: "PDF", size: "1.2 MB", date: "12.04.2026", category: "Нормативы" },
      { id: "mat2", title: "Устав объединения", type: "Docs", size: "0.8 MB", date: "15.04.2026", category: "Документы" }
    ]
  },
  {
    id: "m2",
    title: "Методика обучения",
    description: "Планы занятий, конспекты и рекомендации по проведению уроков.",
    category: "Педагогика",
    materials: [
      { id: "mat3", title: "План занятий на май", type: "PDF", size: "2.4 MB", date: "10.05.2026", category: "Планы" }
    ]
  }
];

let USERS = [
  { 
    id: "POL-77215", 
    name: "Иван Иванов", 
    email: "user@polymya.by", 
    password: "password123",
    role: "user", 
    club: "ЮСП МЧС", 
    firstName: "Иван",
    lastName: "Иванов",
    patronymic: "Иванович",
    educationalInstitution: "СШ №1",
    isApproved: true,
    avatar: null,
    results: [{ testId: "t1", score: 2, total: 2, date: "2024-05-14" }],
    activityLogs: [
      { action: "Просмотр раздела: Обучение", date: "2024-05-14 10:20" },
      { action: "Прохождение теста: ПБ", date: "2024-05-14 10:45" }
    ],
    studyProgress: {} as Record<string, { timeSpent: number, completed: boolean }>
  },
  { 
    id: "ADM-00001", 
    name: "Администратор 1", 
    email: "admin1@polymya.by", 
    password: "admin",
    role: "admin", 
    club: "РЦСиЭ", 
    firstName: "Администратор",
    lastName: "Главный",
    educationalInstitution: "МЧС",
    isApproved: true,
    avatar: null,
    results: [],
    activityLogs: [],
    studyProgress: {} as Record<string, { timeSpent: number, completed: boolean }>
  },
];

let UNIONS = [
  {
    id: "union-1",
    name: "Центральный отряд ЮСП",
    description: "Объединение юных спасателей центрального района.",
    leaderIds: ["ADM-00001"],
    memberIds: ["POL-77215", "POL-99102"]
  }
];

let MESSAGES = [
  { id: "m1", unionId: "union-1", senderId: "ADM-00001", text: "Привет всем! Начинаем подготовку.", timestamp: new Date().toISOString(), type: "text" }
];

const generateID = (prefix = "POL") => {
  return `${prefix}-${Math.floor(10000 + Math.random() * 90000)}`;
};

// Socket.io Handlers
io.on("connection", (socket) => {
  console.log("Client connected:", socket.id);

  socket.on("join_union", (unionId) => {
    socket.join(unionId);
    console.log(`Socket ${socket.id} joined union ${unionId}`);
  });

  socket.on("send_message", (data) => {
    const newMessage = {
      id: Date.now().toString(),
      unionId: data.unionId,
      senderId: data.senderId,
      text: data.text,
      fileUrl: data.fileUrl,
      fileName: data.fileName,
      timestamp: new Date().toISOString(),
      type: data.type || "text"
    };
    MESSAGES.push(newMessage);
    io.to(data.unionId).emit("receive_message", newMessage);
  });

  socket.on("disconnect", () => {
    console.log("Client disconnected");
  });
});

// API Routes
app.get("/api/blocks", (req, res) => {
  const { unionId } = req.query;
  if (unionId) {
    res.json(EDUCATIONAL_BLOCKS.filter(b => b.unionId === unionId));
  } else {
    res.json(EDUCATIONAL_BLOCKS.filter(b => !b.unionId));
  }
});

app.get("/api/methodical-blocks", (req, res) => {
  res.json(METHODICAL_BLOCKS);
});

app.post("/api/methodical-blocks", (req, res) => {
  const newBlock = { id: `m_${Date.now()}`, materials: [], ...req.body };
  METHODICAL_BLOCKS.push(newBlock);
  res.status(201).json(newBlock);
});

app.put("/api/methodical-blocks/:id", (req, res) => {
  const { id } = req.params;
  const index = METHODICAL_BLOCKS.findIndex(b => b.id === id);
  if (index !== -1) {
    METHODICAL_BLOCKS[index] = { ...METHODICAL_BLOCKS[index], ...req.body };
    res.json(METHODICAL_BLOCKS[index]);
  } else {
    res.status(404).json({ error: "Methodical block not found" });
  }
});

app.delete("/api/methodical-blocks/:id", (req, res) => {
  const { id } = req.params;
  METHODICAL_BLOCKS = METHODICAL_BLOCKS.filter(b => b.id !== id);
  res.status(204).send();
});

app.get("/api/standalone-tests", (req, res) => {
  const { unionId } = req.query;
  if (unionId) {
    res.json(STANDALONE_TESTS.filter(t => t.unionId === unionId));
  } else {
    res.json(STANDALONE_TESTS.filter(t => !t.unionId));
  }
});

app.post("/api/standalone-tests", (req, res) => {
  const newTest = { id: Date.now().toString(), questions: [], ...req.body };
  STANDALONE_TESTS.push(newTest);
  res.status(201).json(newTest);
});

app.put("/api/standalone-tests/:id", (req, res) => {
  const { id } = req.params;
  const index = STANDALONE_TESTS.findIndex(t => t.id === id);
  if (index !== -1) {
    STANDALONE_TESTS[index] = { ...STANDALONE_TESTS[index], ...req.body };
    res.json(STANDALONE_TESTS[index]);
  } else {
    res.status(404).json({ error: "Test not found" });
  }
});

app.delete("/api/standalone-tests/:id", (req, res) => {
  const { id } = req.params;
  STANDALONE_TESTS = STANDALONE_TESTS.filter(t => t.id !== id);
  res.status(204).send();
});

app.post("/api/blocks", (req, res) => {
  const newBlock = { 
    id: Date.now().toString(), 
    lessons: req.body.lessons?.map((l: any) => ({ ...l, tests: l.tests || [] })) || [], 
    tests: [], 
    ...req.body 
  };
  EDUCATIONAL_BLOCKS.push(newBlock);
  res.status(201).json(newBlock);
});

app.put("/api/blocks/:id", (req, res) => {
  const { id } = req.params;
  const index = EDUCATIONAL_BLOCKS.findIndex(b => b.id === id);
  if (index !== -1) {
    EDUCATIONAL_BLOCKS[index] = { ...EDUCATIONAL_BLOCKS[index], ...req.body };
    res.json(EDUCATIONAL_BLOCKS[index]);
  } else {
    res.status(404).json({ error: "Block not found" });
  }
});

app.get("/api/library", (req, res) => {
  const { unionId } = req.query;
  if (unionId) {
    res.json(LIBRARY_ITEMS.filter(l => l.unionId === unionId));
  } else {
    res.json(LIBRARY_ITEMS.filter(l => !l.unionId));
  }
});

app.get("/api/library-categories", (req, res) => {
  res.json(LIBRARY_CATEGORIES);
});

app.put("/api/library-categories", (req, res) => {
  if (Array.isArray(req.body)) {
    LIBRARY_CATEGORIES = req.body;
    res.json(LIBRARY_CATEGORIES);
  } else {
    res.status(400).json({ error: "Invalid categories format" });
  }
});

app.get("/api/methodical-categories", (req, res) => {
  res.json(METHODICAL_CATEGORIES);
});

app.put("/api/methodical-categories", (req, res) => {
  if (Array.isArray(req.body)) {
    METHODICAL_CATEGORIES = req.body;
    res.json(METHODICAL_CATEGORIES);
  } else {
    res.status(400).json({ error: "Invalid categories format" });
  }
});

app.post("/api/library", (req, res) => {
  const newItem = { id: Date.now().toString(), ...req.body };
  LIBRARY_ITEMS.push(newItem);
  res.status(201).json(newItem);
});

app.get("/api/users", (req, res) => {
  res.json(USERS);
});

app.get("/api/users/leaderboard", (req, res) => {
  res.json([]);
});

app.post("/api/users/register", (req, res) => {
  const newUser = { 
    id: generateID(req.body.role === 'admin' ? 'ADM' : 'POL'), 
    results: [], 
    activityLogs: [],
    studyProgress: {},
    isApproved: false,
    avatar: null,
    club: req.body.club || "",
    educationalInstitution: req.body.educationalInstitution || "",
    ...req.body 
  };
  USERS.push(newUser);
  res.status(201).json(newUser);
});

app.put("/api/users/:id/approve", (req, res) => {
  const user = USERS.find(u => u.id === req.params.id);
  if (user) {
    user.isApproved = true;
    res.json(user);
  } else {
    res.status(404).json({ error: "User not found" });
  }
});

// Union Routes
app.get("/api/unions", (req, res) => {
  const { userId, role } = req.query;
  if (role === 'admin') {
    res.json(UNIONS);
  } else {
    res.json(UNIONS.filter(u => u.leaderIds.includes(userId as string) || u.memberIds.includes(userId as string)));
  }
});

app.post("/api/unions", (req, res) => {
  const newUnion = {
    id: `union-${Date.now()}`,
    leaderIds: [],
    memberIds: [],
    ...req.body
  };
  UNIONS.push(newUnion);
  res.status(201).json(newUnion);
});

app.put("/api/unions/:id", (req, res) => {
  const { id } = req.params;
  const index = UNIONS.findIndex(u => u.id === id);
  if (index !== -1) {
    UNIONS[index] = { ...UNIONS[index], ...req.body };
    res.json(UNIONS[index]);
  } else {
    res.status(404).json({ error: "Union not found" });
  }
});

app.delete("/api/unions/:id", (req, res) => {
  const { id } = req.params;
  UNIONS = UNIONS.filter(u => u.id !== id);
  res.status(204).send();
});

app.get("/api/unions/:id/messages", (req, res) => {
  res.json(MESSAGES.filter(m => m.unionId === req.params.id));
});

app.delete("/api/messages/:id", (req, res) => {
  const index = MESSAGES.findIndex(m => m.id === req.params.id);
  if (index !== -1) {
    MESSAGES.splice(index, 1);
    res.status(204).send();
  } else {
    res.status(404).json({ error: "Message not found" });
  }
});

app.get("/api/admin/conversations", (req, res) => {
  // Group all messages by unionId or directId
  const groups: Record<string, any> = {};
  
  MESSAGES.forEach(m => {
    if (!groups[m.unionId]) {
      groups[m.unionId] = {
        id: m.unionId,
        lastMessage: m.text,
        timestamp: m.timestamp,
        messages: []
      };
    }
    groups[m.unionId].messages.push(m);
    if (new Date(m.timestamp) > new Date(groups[m.unionId].timestamp)) {
      groups[m.unionId].lastMessage = m.text;
      groups[m.unionId].timestamp = m.timestamp;
    }
  });

  res.json(Object.values(groups));
});

app.post("/api/unions/:id/members", (req, res) => {
  const union = UNIONS.find(u => u.id === req.params.id);
  if (union) {
    const { userId, role } = req.body;
    if (role === 'leader') {
      if (!union.leaderIds.includes(userId)) union.leaderIds.push(userId);
    } else {
      if (!union.memberIds.includes(userId)) union.memberIds.push(userId);
    }
    res.json(union);
  } else {
    res.status(404).json({ error: "Union not found" });
  }
});

app.put("/api/users/:id", (req, res) => {
  const { id } = req.params;
  const index = USERS.findIndex(u => u.id === id);
  if (index !== -1) {
    const { password, ...otherData } = req.body;
    USERS[index] = { 
      ...USERS[index], 
      ...otherData,
      name: otherData.firstName && otherData.lastName ? `${otherData.firstName} ${otherData.lastName}` : USERS[index].name
    };
    if (password) {
      USERS[index].password = password;
    }
    res.json(USERS[index]);
  } else {
    res.status(404).json({ error: "User not found" });
  }
});

// Study time tracking endpoint
app.post("/api/users/:id/study-time", (req, res) => {
  const { id } = req.params;
  const { lessonId, seconds, singleSessionSeconds } = req.body;
  const index = USERS.findIndex(u => u.id === id);
  
  if (index !== -1) {
    const user = USERS[index];
    if (!user.studyProgress) user.studyProgress = {};
    if (!user.studyProgress[lessonId]) {
      user.studyProgress[lessonId] = { timeSpent: 0, completed: false };
    }
    
    user.studyProgress[lessonId].timeSpent += seconds;
    
    // Completion logic: > 10m (600s) at once OR > 20m (1200s) total
    if (singleSessionSeconds >= 600 || user.studyProgress[lessonId].timeSpent >= 1200) {
      if (!user.studyProgress[lessonId].completed) {
        user.studyProgress[lessonId].completed = true;
        user.activityLogs.unshift({
          action: `Урок пройден: ${lessonId}`,
          date: new Date().toLocaleString()
        });
      }
    }
    
    res.json({ success: true, progress: user.studyProgress[lessonId] });
  } else {
    res.status(404).json({ error: "User not found" });
  }
});

// Activity logging endpoint
app.post("/api/users/:id/log", (req, res) => {
  const { id } = req.params;
  const { action } = req.body;
  const index = USERS.findIndex(u => u.id === id);
  if (index !== -1) {
    USERS[index].activityLogs.unshift({
      action,
      date: new Date().toLocaleString()
    });
    res.json({ success: true });
  } else {
    res.status(404).json({ error: "User not found" });
  }
});

app.post("/api/users/:id/results", (req, res) => {
  const { id } = req.params;
  const { testId, score, total } = req.body;
  const index = USERS.findIndex(u => u.id === id);
  if (index !== -1) {
    const result = { testId, score, total, date: new Date().toISOString() };
    USERS[index].results.unshift(result);
    res.json({ success: true, result });
  } else {
    res.status(404).json({ error: "User not found" });
  }
});

app.post("/api/ai/ask", async (req, res) => {
  try {
    const { message, lessonId } = req.body;
    
    // Build context from educational blocks
    let context = "ИНФОРМАЦИЯ ИЗ УРОКОВ:\n";
    EDUCATIONAL_BLOCKS.forEach(block => {
      block.lessons.forEach(lesson => {
        context += `Урок: ${lesson.title}. Содержание: ${lesson.content}\n`;
      });
    });

    const prompt = `
      Ты — ИИ-ассистент платформы спасателей. 
      Твоя задача: помогать ученикам, используя ТОЛЬКО предоставленную ниже информацию из учебных модулей.
      ПРАВИЛА:
      1. Не давай прямых ответов, если это возможно. Давай выдержки из уроков или направляй к материалам.
      2. Если информации нет в контексте, вежливо скажи, что не можешь ответить на этот вопрос, так как его нет в программе.
      3. Никогда не упоминай свое название или название модели ИИ.
      4. Отвечай на русском языке.
      
      КОНТЕКСТ:
      ${context}
      
      ВОПРОС ПОЛЬЗОВАТЕЛЯ:
      ${message}
    `;

    const result = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt
    });

    res.json({ text: result.text });
  } catch (error) {
    console.error("AI Assistant Error:", error);
    res.status(500).json({ error: "Ошибка ИИ помощника" });
  }
});

// Vite middleware setup
async function setupVite() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }
}

setupVite().then(() => {
  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running at http://localhost:${PORT}`);
  });
});
