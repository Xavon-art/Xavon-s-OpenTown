// Shared by the Node server (validation + routing) and the browser (UI).
// Keep this file dependency-free and safe to import on both sides.

export const DEPARTMENTS = [
  {
    id: 'files',
    code: '01',
    name: 'File Department',
    short: 'Files',
    roomLabel: 'PAPER & FILE DEPT',
    tagline: 'Paper, pixels, and polite paperwork.',
    icon: 'files',
    color: '#e4572e',
    deep: '#8f2d10',
    soft: '#fde5d8',
    crew: ['Mira', 'Jun', 'Tito', 'Lia']
  },
  {
    id: 'video',
    code: '02',
    name: 'Video Department',
    short: 'Video',
    roomLabel: 'VIDEO DEPT',
    tagline: 'Lights, cameras, slightly questionable dance moves.',
    icon: 'video',
    color: '#7357e8',
    deep: '#3d2a9e',
    soft: '#e8e2ff',
    crew: ['Nico', 'Bea', 'Ravi', 'Cleo']
  },
  {
    id: 'audio',
    code: '03',
    name: 'Audio Department',
    short: 'Audio',
    roomLabel: 'AUDIO DEPT',
    tagline: 'Good vibes, loud speakers, one very spoiled cat.',
    icon: 'audio',
    color: '#0f8f82',
    deep: '#075e56',
    soft: '#d6f4ee',
    crew: ['Kai', 'Sofi', 'Milo', 'Nica']
  },
  {
    id: 'download',
    code: '04',
    name: 'Download Department',
    short: 'Downloads',
    roomLabel: 'DOWNLOAD DEPT',
    tagline: 'The night shift that fetches videos from the internet.',
    icon: 'download',
    color: '#2563eb',
    deep: '#153e96',
    soft: '#dce9ff',
    crew: ['Riku', 'Tala', 'Toto', 'Ace']
  }
];

export const TOOLS = [
  // ── File Department ────────────────────────────────────────────────
  {
    id: 'docx-pdf',
    dept: 'files',
    from: 'DOCX',
    to: 'PDF',
    name: 'Word to PDF',
    desc: 'Turn a Word document into a clean, print-ready PDF.',
    kind: 'local',
    icon: 'doc',
    accept: ['.docx'],
    outExt: '.pdf',
    maxMB: 50,
    est: '~3 sec'
  },
  {
    id: 'txt-pdf',
    dept: 'files',
    from: 'TXT',
    to: 'PDF',
    name: 'Text to PDF',
    desc: 'Plain text in, tidy A4 pages out.',
    kind: 'local',
    icon: 'text',
    accept: ['.txt'],
    outExt: '.pdf',
    maxMB: 20,
    est: '~2 sec'
  },
  {
    id: 'md-pdf',
    dept: 'files',
    from: 'MD',
    to: 'PDF',
    name: 'Markdown to PDF',
    desc: 'Render Markdown notes into a nicely typeset PDF.',
    kind: 'local',
    icon: 'markdown',
    accept: ['.md', '.markdown'],
    outExt: '.pdf',
    maxMB: 20,
    est: '~2 sec'
  },
  {
    id: 'image-pdf',
    dept: 'files',
    from: 'IMG',
    to: 'PDF',
    name: 'Image to PDF',
    desc: 'Wrap a JPG, PNG or WebP image in a one-page PDF.',
    kind: 'local',
    icon: 'image',
    accept: ['.jpg', '.jpeg', '.png', '.webp'],
    outExt: '.pdf',
    maxMB: 50,
    est: '~3 sec'
  },
  {
    id: 'png-jpg',
    dept: 'files',
    from: 'PNG',
    to: 'JPG',
    name: 'PNG to JPG',
    desc: 'Flatten a PNG onto white and save a lightweight JPG.',
    kind: 'local',
    icon: 'image',
    accept: ['.png'],
    outExt: '.jpg',
    maxMB: 50,
    est: '~2 sec'
  },
  {
    id: 'jpg-png',
    dept: 'files',
    from: 'JPG',
    to: 'PNG',
    name: 'JPG to PNG',
    desc: 'Convert a JPG photo into a lossless PNG.',
    kind: 'local',
    icon: 'image',
    accept: ['.jpg', '.jpeg'],
    outExt: '.png',
    maxMB: 50,
    est: '~2 sec'
  },
  {
    id: 'webp-png',
    dept: 'files',
    from: 'WEBP',
    to: 'PNG',
    name: 'WebP to PNG',
    desc: 'Turn a WebP image into a universally friendly PNG.',
    kind: 'local',
    icon: 'image',
    accept: ['.webp'],
    outExt: '.png',
    maxMB: 50,
    est: '~2 sec'
  },

  // ── Video Department ───────────────────────────────────────────────
  {
    id: 'mov-mp4',
    dept: 'video',
    from: 'MOV',
    to: 'MP4',
    name: 'MOV to MP4',
    desc: 'Convert QuickTime footage into a shareable H.264 MP4.',
    kind: 'local',
    icon: 'video',
    accept: ['.mov'],
    outExt: '.mp4',
    maxMB: 500,
    est: 'depends on length'
  },
  {
    id: 'mkv-mp4',
    dept: 'video',
    from: 'MKV',
    to: 'MP4',
    name: 'MKV to MP4',
    desc: 'Repackage Matroska video as a universally playable MP4.',
    kind: 'local',
    icon: 'video',
    accept: ['.mkv'],
    outExt: '.mp4',
    maxMB: 500,
    est: 'depends on length'
  },
  {
    id: 'webm-mp4',
    dept: 'video',
    from: 'WEBM',
    to: 'MP4',
    name: 'WebM to MP4',
    desc: 'Turn browser-recorded WebM clips into H.264 MP4.',
    kind: 'local',
    icon: 'video',
    accept: ['.webm'],
    outExt: '.mp4',
    maxMB: 500,
    est: 'depends on length'
  },
  {
    id: 'avi-mp4',
    dept: 'video',
    from: 'AVI',
    to: 'MP4',
    name: 'AVI to MP4',
    desc: 'Drag those old AVI files into the modern MP4 era.',
    kind: 'local',
    icon: 'video',
    accept: ['.avi'],
    outExt: '.mp4',
    maxMB: 500,
    est: 'depends on length'
  },
  {
    id: 'mp4-gif',
    dept: 'video',
    from: 'MP4',
    to: 'GIF',
    name: 'MP4 to GIF',
    desc: 'Turn a short clip into a 480px looping GIF.',
    kind: 'local',
    icon: 'gif',
    accept: ['.mp4'],
    outExt: '.gif',
    maxMB: 200,
    est: 'best under 15 sec'
  },

  // ── Audio Department ───────────────────────────────────────────────
  {
    id: 'mp3-wav',
    dept: 'audio',
    from: 'MP3',
    to: 'WAV',
    name: 'MP3 to WAV',
    desc: 'Unpack an MP3 into uncompressed WAV audio.',
    kind: 'local',
    icon: 'audio',
    accept: ['.mp3'],
    outExt: '.wav',
    maxMB: 100,
    est: '~2 sec'
  },
  {
    id: 'wav-mp3',
    dept: 'audio',
    from: 'WAV',
    to: 'MP3',
    name: 'WAV to MP3',
    desc: 'Compress WAV recordings into shareable MP3 files.',
    kind: 'local',
    icon: 'audio',
    accept: ['.wav'],
    outExt: '.mp3',
    maxMB: 250,
    est: '~2 sec'
  },
  {
    id: 'm4a-mp3',
    dept: 'audio',
    from: 'M4A',
    to: 'MP3',
    name: 'M4A to MP3',
    desc: 'Convert voice notes and M4A audio to MP3.',
    kind: 'local',
    icon: 'audio',
    accept: ['.m4a'],
    outExt: '.mp3',
    maxMB: 100,
    est: '~2 sec'
  },
  {
    id: 'ogg-mp3',
    dept: 'audio',
    from: 'OGG',
    to: 'MP3',
    name: 'OGG to MP3',
    desc: 'Turn Ogg Vorbis audio into a trusty MP3.',
    kind: 'local',
    icon: 'audio',
    accept: ['.ogg', '.oga'],
    outExt: '.mp3',
    maxMB: 100,
    est: '~2 sec'
  },
  {
    id: 'mp4-mp3',
    dept: 'audio',
    from: 'MP4',
    to: 'MP3',
    name: 'Video to MP3',
    desc: 'Rip the soundtrack out of an MP4 video.',
    kind: 'local',
    icon: 'music',
    accept: ['.mp4'],
    outExt: '.mp3',
    maxMB: 300,
    est: '~3 sec'
  },

  // ── Download Department ────────────────────────────────────────────
  {
    id: 'youtube-mp4',
    dept: 'download',
    from: 'YouTube',
    to: 'MP4',
    name: 'YouTube to MP4',
    desc: 'Paste a YouTube link. We fetch the video and merge it into an MP4.',
    kind: 'remote',
    service: 'youtube',
    icon: 'youtube',
    outExt: '.mp4',
    placeholder: 'https://www.youtube.com/watch?v=…',
    options: [
      {
        id: 'quality',
        label: 'Max quality',
        type: 'segmented',
        default: '1080',
        choices: [
          { value: '1080', label: '1080p' },
          { value: '720', label: '720p' },
          { value: '480', label: '480p' }
        ]
      }
    ]
  },
  {
    id: 'tiktok-mp4',
    dept: 'download',
    from: 'TikTok',
    to: 'MP4',
    name: 'TikTok to MP4',
    desc: 'Paste a TikTok link. We grab the clean MP4 — no watermark.',
    kind: 'remote',
    service: 'tiktok',
    icon: 'tiktok',
    badge: 'NO WATERMARK',
    outExt: '.mp4',
    placeholder: 'https://www.tiktok.com/@user/video/…',
    options: []
  }
];

export const getTool = (id) => TOOLS.find((tool) => tool.id === id);
export const getDept = (id) => DEPARTMENTS.find((dept) => dept.id === id);
export const toolsForDept = (deptId) => TOOLS.filter((tool) => tool.dept === deptId);
