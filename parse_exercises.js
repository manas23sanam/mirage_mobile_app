const fs = require('fs');
const https = require('https');

const mdContent = fs.readFileSync('exercises.md', 'utf-8');

const lines = mdContent.split('\n');
const exercises = [];
let currentMuscleGroup = '';

const checkUrl = (url) => {
  return new Promise((resolve) => {
    https.request(url, { method: 'HEAD' }, (res) => {
      resolve(res.statusCode >= 200 && res.statusCode < 400);
    }).on('error', () => resolve(false)).end();
  });
};

const formatGifUrl = (name) => {
  const formatted = name.replace(/ /g, '-').replace(/[^a-zA-Z-]/g, '');
  return `https://fitnessprogramer.com/wp-content/uploads/2021/02/${formatted}.gif`;
};

const parse = async () => {
  let ex = null;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (line.startsWith('## ')) {
      currentMuscleGroup = line.replace('## ', '').split(' ')[0];
      currentMuscleGroup = currentMuscleGroup.charAt(0).toUpperCase() + currentMuscleGroup.slice(1).toLowerCase();
    } else if (line.match(/^\d+\.\s\*\*(.+?)\*\*\s—\s\*(.+?)\*$/)) {
      if (ex) exercises.push(ex);
      const match = line.match(/^\d+\.\s\*\*(.+?)\*\*\s—\s\*(.+?)\*$/);
      ex = {
        id: (exercises.length + 1).toString(),
        name: match[1],
        muscleGroup: currentMuscleGroup,
        equipment: match[2],
        sets: '3x10',
        desc: '',
        instructions: [],
        video: ''
      };
    } else if (ex && line.length > 0 && !line.startsWith('---') && !line.startsWith('###')) {
      if (!ex.desc) {
        ex.desc = line;
      }
      ex.instructions.push(line);
    }
  }
  if (ex) exercises.push(ex);

  console.log(`Parsed ${exercises.length} exercises. Attempting to fetch GIF URLs...`);

  const genericUrl = 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=800&q=80';

  for (let e of exercises) {
    const url = formatGifUrl(e.name);
    const valid = await checkUrl(url);
    if (valid) {
      e.video = url;
    } else {
      // Try alternative formats, or fallback
      const altUrl = `https://fitnessprogramer.com/wp-content/uploads/2021/11/${e.name.replace(/ /g, '-').replace(/[^a-zA-Z-]/g, '')}.gif`;
      const validAlt = await checkUrl(altUrl);
      if (validAlt) {
        e.video = altUrl;
      } else {
        e.video = genericUrl;
      }
    }
    process.stdout.write(e.video === genericUrl ? 'F' : 'S');
  }

  const tsContent = `// Auto-generated exercise data\nexport const exercisesData = ${JSON.stringify(exercises, null, 2)};\n`;
  
  if (!fs.existsSync('src/data')) {
    fs.mkdirSync('src/data', { recursive: true });
  }
  fs.writeFileSync('src/data/exercisesData.ts', tsContent);
  console.log('\nDone! Wrote to src/data/exercisesData.ts');
};

parse();
