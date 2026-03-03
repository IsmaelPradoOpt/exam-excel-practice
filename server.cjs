const express = require('express');
const cors = require('cors');
const multer = require('multer');
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const app = express();
const PORT = 3001;

app.use(cors());
// increase payload size limit so history POSTs with large data don't hit 413
app.use(express.json({ limit: '50mb' }));
// also parse urlencoded bodies in case front sends that format
app.use(express.urlencoded({ limit: '50mb', extended: true }));

const DATA_DIR = path.join(__dirname, 'data');
const EXAMS_DIR = path.join(DATA_DIR, 'exams');
const HISTORY_DIR = path.join(DATA_DIR, 'history');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}
if (!fs.existsSync(EXAMS_DIR)) {
  fs.mkdirSync(EXAMS_DIR, { recursive: true });
}
if (!fs.existsSync(HISTORY_DIR)) {
  fs.mkdirSync(HISTORY_DIR, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, EXAMS_DIR);
  },
  filename: (req, file, cb) => {
    const uniqueName = `${Date.now()}-${file.originalname}`;
    cb(null, uniqueName);
  }
});

const upload = multer({ storage });

app.get('/api/exams', (req, res) => {
  try {
    const files = fs.readdirSync(EXAMS_DIR);
    const exams = files
      .filter(f => f.endsWith('.xlsx') || f.endsWith('.xls'))
      .map(f => {
        const filePath = path.join(EXAMS_DIR, f);
        const stats = fs.statSync(filePath);
        return {
          id: f.replace(/\.[^/.]+$/, ''),
          name: f.replace(/\.[^/.]+$/, '').replace(/^\d+-/, ''),
          filename: f,
          size: stats.size,
          createdAt: stats.birthtime
        };
      });
    res.json(exams);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/exams', upload.single('file'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No se recibió archivo' });
    }
    res.json({
      success: true,
      filename: req.file.filename,
      originalName: req.file.originalname
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/exams/:filename', (req, res) => {
  try {
    const filePath = path.join(EXAMS_DIR, req.params.filename);
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'Archivo no encontrado' });
    }
    res.download(filePath);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.delete('/api/exams/:filename', (req, res) => {
  try {
    const filePath = path.join(EXAMS_DIR, req.params.filename);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      res.json({ success: true });
    } else {
      res.status(404).json({ error: 'Archivo no encontrado' });
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/history', (req, res) => {
  try {
    const files = fs.readdirSync(HISTORY_DIR);
    const history = files
      .filter(f => f.endsWith('.json'))
      .map(f => {
        const filePath = path.join(HISTORY_DIR, f);
        const data = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
        return data;
      })
      .sort((a, b) => new Date(b.date) - new Date(a.date));
    res.json(history);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/history', (req, res) => {
  try {
    const result = req.body;
    const id = result.id || uuidv4();
    const filename = `${id}.json`;
    const filePath = path.join(HISTORY_DIR, filename);
    fs.writeFileSync(filePath, JSON.stringify(result, null, 2));
    res.json({ success: true, id });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.delete('/api/history/:id', (req, res) => {
  try {
    const filePath = path.join(HISTORY_DIR, `${req.params.id}.json`);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      res.json({ success: true });
    } else {
      res.status(404).json({ error: 'Registro no encontrado' });
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.delete('/api/history', (req, res) => {
  try {
    const files = fs.readdirSync(HISTORY_DIR);
    files.forEach(f => {
      if (f.endsWith('.json')) {
        fs.unlinkSync(path.join(HISTORY_DIR, f));
      }
    });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`API server running on http://localhost:${PORT}`);
});
