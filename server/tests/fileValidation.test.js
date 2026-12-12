const fs = require('fs');
const os = require('os');
const path = require('path');

const TEST_UPLOAD_DIR = path.join(os.tmpdir(), `deptnotes-test-uploads-${process.pid}`);
process.env.UPLOAD_DIR = TEST_UPLOAD_DIR;

const bcrypt = require('bcrypt');
const request = require('supertest');
const app = require('../src/app');
const Department = require('../src/models/Department');
const User = require('../src/models/User');
const Note = require('../src/models/Note');
const AuditLog = require('../src/models/AuditLog');
const { connectTestDb, clearTestDb, closeTestDb } = require('./helpers/testDb');
const {
  createValidTextPdfBuffer,
  createImageHeavyPdfBuffer,
  createValidDocxBuffer,
  createValidPptxBuffer,
  createOle2Buffer,
  createJpegBuffer,
  createPngBuffer,
  createPlainZipBuffer,
} = require('./helpers/fixtures');

const PASS = 'Academic!2026Pass';

async function loginAs(email) {
  const agent = request.agent(app);
  const csrf1 = (await agent.get('/api/auth/csrf-token')).body.csrfToken;
  const loginRes = await agent
    .post('/api/auth/login')
    .set('X-CSRF-Token', csrf1)
    .send({ email, password: PASS });
  expect(loginRes.status).toBe(200);
  const csrf2 = (await agent.get('/api/auth/csrf-token')).body.csrfToken;
  return { agent, csrfToken: csrf2 };
}

describe('Phase B: Upload Security, Magic Bytes, Private Storage & Audit Logs', () => {
  let cseDept;
  let eceDept;
  let cseStudent;
  let eceStudent;

  beforeAll(async () => {
    await connectTestDb();
  });

  beforeEach(async () => {
    await clearTestDb();
    fs.rmSync(TEST_UPLOAD_DIR, { recursive: true, force: true });

    cseDept = await Department.create({ code: 'CSE', name: 'Computer Science', accentColor: '#2563EB' });
    eceDept = await Department.create({ code: 'ECE', name: 'Electronics', accentColor: '#0D9488' });
    const hash = await bcrypt.hash(PASS, 4);

    cseStudent = await User.create({
      name: 'CSE Student',
      email: 'cse.stu@college.edu',
      passwordHash: hash,
      role: 'student',
      department: cseDept._id,
      status: 'active',
    });

    eceStudent = await User.create({
      name: 'ECE Student',
      email: 'ece.stu@college.edu',
      passwordHash: hash,
      role: 'student',
      department: eceDept._id,
      status: 'active',
    });
  });

  afterAll(async () => {
    fs.rmSync(TEST_UPLOAD_DIR, { recursive: true, force: true });
    await closeTestDb();
  });

  test('accepts valid PDF, PPTX, DOCX, DOC, and PPT with randomized private filenames', async () => {
    const { agent, csrfToken } = await loginAs(cseStudent.email);

    const samples = [
      { name: 'lecture.pdf', mime: 'application/pdf', buf: await createValidTextPdfBuffer(), ext: '.pdf' },
      { name: 'slides.pptx', mime: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', buf: await createValidPptxBuffer(), ext: '.pptx' },
      { name: 'notes.docx', mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', buf: await createValidDocxBuffer(), ext: '.docx' },
      { name: 'legacy.doc', mime: 'application/msword', buf: createOle2Buffer(), ext: '.doc' },
      { name: 'legacy.ppt', mime: 'application/vnd.ms-powerpoint', buf: createOle2Buffer(), ext: '.ppt' },
    ];

    for (const sample of samples) {
      const res = await agent
        .post('/api/notes')
        .set('X-CSRF-Token', csrfToken)
        .field('title', `Valid ${sample.ext} Note`)
        .field('subject', 'Algorithms')
        .field('semester', '4')
        .field('visibility', 'department')
        .attach('file', sample.buf, { filename: sample.name, contentType: sample.mime });

      expect(res.status).toBe(201);
      expect(res.body.note.file.extension).toBe(sample.ext);
      expect(res.body.note.file.storedName).toBeUndefined();
      expect(JSON.stringify(res.body)).not.toContain(TEST_UPLOAD_DIR);

      const dbNote = await Note.findById(res.body.note.id);
      expect(dbNote.currentFile.storedName).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(pdf|ppt|pptx|doc|docx)$/
      );
      expect(dbNote.currentFile.storedName).not.toContain(sample.name);
      expect(fs.existsSync(path.join(TEST_UPLOAD_DIR, 'notes', dbNote.currentFile.storedName))).toBe(true);
    }

    // Quarantine folder must be empty after uploads
    const quarantineFiles = fs.readdirSync(path.join(TEST_UPLOAD_DIR, 'quarantine'));
    expect(quarantineFiles).toHaveLength(0);
  });

  test('rejects disguised .jpg renamed to .pdf, PNG as .docx, SVG, raw images, and plain ZIP', async () => {
    const { agent, csrfToken } = await loginAs(cseStudent.email);

    const maliciousSamples = [
      {
        label: 'JPEG disguised as PDF',
        buf: createJpegBuffer(),
        filename: 'holiday-photo.pdf',
        contentType: 'application/pdf',
      },
      {
        label: 'PNG disguised as DOCX',
        buf: createPngBuffer(),
        filename: 'screenshot.docx',
        contentType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      },
      {
        label: 'Raw JPG upload',
        buf: createJpegBuffer(),
        filename: 'photo.jpg',
        contentType: 'image/jpeg',
      },
      {
        label: 'SVG disguised as PDF',
        buf: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'),
        filename: 'diagram.pdf',
        contentType: 'application/pdf',
      },
      {
        label: 'Plain ZIP disguised as DOCX',
        buf: await createPlainZipBuffer(),
        filename: 'archive.docx',
        contentType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      },
    ];

    for (const item of maliciousSamples) {
      const res = await agent
        .post('/api/notes')
        .set('X-CSRF-Token', csrfToken)
        .field('title', `Rejected ${item.label}`)
        .field('subject', 'Security')
        .field('semester', '5')
        .attach('file', item.buf, { filename: item.filename, contentType: item.contentType });

      expect(res.status).toBe(400);
      expect(res.body.error).toBeTruthy();
    }

    expect(await Note.countDocuments()).toBe(0);
    const quarantineDir = path.join(TEST_UPLOAD_DIR, 'quarantine');
    if (fs.existsSync(quarantineDir)) {
      expect(fs.readdirSync(quarantineDir)).toHaveLength(0);
    }
  });

  test('rejects files exceeding 20 MB limit', async () => {
    const { agent, csrfToken } = await loginAs(cseStudent.email);
    const oversized = Buffer.alloc(20 * 1024 * 1024 + 512, 0x41);
    Buffer.from('%PDF-1.4\n').copy(oversized, 0);

    const res = await agent
      .post('/api/notes')
      .set('X-CSRF-Token', csrfToken)
      .field('title', 'Oversized PDF')
      .field('subject', 'Networks')
      .field('semester', '6')
      .attach('file', oversized, { filename: 'huge.pdf', contentType: 'application/pdf' });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/20 MB/i);
  });

  test('flags image-heavy PDF uploads for admin review and logs audit event', async () => {
    const { agent, csrfToken } = await loginAs(cseStudent.email);
    const imgPdf = createImageHeavyPdfBuffer();

    const res = await agent
      .post('/api/notes')
      .set('X-CSRF-Token', csrfToken)
      .field('title', 'Scanned Whiteboard PDF')
      .field('subject', 'Physics')
      .field('semester', '1')
      .attach('file', imgPdf, { filename: 'whiteboard.pdf', contentType: 'application/pdf' });

    expect(res.status).toBe(201);
    expect(res.body.note.flaggedForReview).toBe(true);
    expect(res.body.note.reviewStatus).toBe('flagged');

    const flagLog = await AuditLog.findOne({ action: 'note_flagged', targetId: res.body.note.id });
    expect(flagLog).not.toBeNull();
  });

  test('serves files only via authenticated permission check and writes upload, view, and download audit logs', async () => {
    const { agent: cseAgent, csrfToken: cseCsrf } = await loginAs(cseStudent.email);
    const pdfBuf = await createValidTextPdfBuffer('Private CSE Study Guide');

    const uploadRes = await cseAgent
      .post('/api/notes')
      .set('X-CSRF-Token', cseCsrf)
      .field('title', 'CSE Only Notes')
      .field('subject', 'Compilers')
      .field('semester', '6')
      .field('visibility', 'department')
      .attach('file', pdfBuf, { filename: 'compilers.pdf', contentType: 'application/pdf' });

    expect(uploadRes.status).toBe(201);
    const noteId = uploadRes.body.note.id;
    const dbNote = await Note.findById(noteId);

    // Direct static URL must not exist
    const staticAttempt = await request(app).get(`/uploads/notes/${dbNote.currentFile.storedName}`);
    expect(staticAttempt.status).toBe(404);

    // Unauthenticated preview/download must return 401
    expect((await request(app).get(`/api/notes/${noteId}/preview`)).status).toBe(401);
    expect((await request(app).get(`/api/notes/${noteId}/download`)).status).toBe(401);

    // Unauthorized ECE user gets 404 (not 403)
    const { agent: eceAgent } = await loginAs(eceStudent.email);
    expect((await eceAgent.get(`/api/notes/${noteId}`)).status).toBe(404);
    expect((await eceAgent.get(`/api/notes/${noteId}/preview`)).status).toBe(404);
    expect((await eceAgent.get(`/api/notes/${noteId}/download`)).status).toBe(404);

    // Authorized CSE user can preview and download
    const previewRes = await cseAgent.get(`/api/notes/${noteId}/preview`);
    expect(previewRes.status).toBe(200);
    expect(previewRes.headers['content-type']).toContain('application/pdf');
    expect(previewRes.headers['content-disposition']).toContain('inline');
    expect(previewRes.headers['x-content-type-options']).toBe('nosniff');

    const downloadRes = await cseAgent.get(`/api/notes/${noteId}/download`);
    expect(downloadRes.status).toBe(200);
    expect(downloadRes.headers['content-disposition']).toContain('attachment');

    const updated = await Note.findById(noteId);
    expect(updated.downloadCount).toBe(1);

    const auditActions = (await AuditLog.find({ targetId: noteId })).map((l) => l.action);
    expect(auditActions).toEqual(
      expect.arrayContaining(['note_uploaded', 'note_viewed', 'note_downloaded'])
    );
  });
});
