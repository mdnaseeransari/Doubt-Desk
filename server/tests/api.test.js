const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const request = require('supertest');
const app = require('../src/app');
const Doubt = require('../src/models/Doubt');
const User = require('../src/models/User');
const { createToken } = require('../src/utils/auth');

const TEST_DATABASE_NAME = 'doubt-desk-test';
const PASSWORD = 'test-password-123';
const VALID_DOUBT = {
  title: 'Help with recursion',
  description: 'I need help understanding recursive calls.',
  subject: 'DSA'
};

function assertTestDatabase() {
  const uri = new URL(process.env.MONGODB_URI);
  if (uri.pathname.replace(/^\//, '') !== TEST_DATABASE_NAME) {
    throw new Error(`Refusing database operation outside ${TEST_DATABASE_NAME}`);
  }
}

async function createUser(role, name) {
  const passwordHash = await bcrypt.hash(PASSWORD, 4);
  return User.create({
    name,
    email: `${name.toLowerCase().replace(/\s/g, '.')}.${Date.now()}.${Math.random().toString(16).slice(2)}@example.com`,
    passwordHash,
    role
  });
}

async function tokenFor(user) {
  return createToken(user);
}

async function createDoubt(student, status = 'open') {
  return Doubt.create({
    ...VALID_DOUBT,
    student: student._id,
    status,
    answer: status === 'open' ? null : {
      teacher: (await User.findOne({ role: 'teacher' }))._id,
      body: 'Try tracing each recursive call.',
      createdAt: new Date()
    }
  });
}

beforeAll(async () => {
  assertTestDatabase();
  await mongoose.connect(process.env.MONGODB_URI);
  assertTestDatabase();
  await Promise.all([User.init(), Doubt.init()]);
});

beforeEach(async () => {
  assertTestDatabase();
  await mongoose.connection.db.dropDatabase();
  await Promise.all([User.init(), Doubt.init()]);
});

afterAll(async () => {
  if (mongoose.connection.readyState === 1) {
    assertTestDatabase();
    await mongoose.connection.db.dropDatabase();
    await mongoose.disconnect();
  }
});

describe('authentication API', () => {
  test('registers a student, rejects a supplied role, and logs in', async () => {
    const rejected = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Student One', email: 'role@example.com', password: PASSWORD, role: 'teacher' });
    expect(rejected.status).toBe(400);

    const registration = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Student One', email: 'student@example.com', password: PASSWORD });
    expect(registration.status).toBe(201);
    expect(registration.body.user.role).toBe('student');
    expect(registration.body.user.passwordHash).toBeUndefined();
    expect(registration.body.token).toEqual(expect.any(String));

    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: 'student@example.com', password: PASSWORD });
    expect(login.status).toBe(200);
    expect(login.body.user.email).toBe('student@example.com');
    expect(login.body.user.passwordHash).toBeUndefined();
  });

  test('returns validation errors for invalid registration and login payloads', async () => {
    const registration = await request(app)
      .post('/api/auth/register')
      .send({ name: 'S', email: 'not-an-email', password: 'short' });
    expect(registration.status).toBe(400);

    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: 'not-an-email', password: 'anything' });
    expect(login.status).toBe(400);
  });
});

describe('doubt API', () => {
  let student;
  let otherStudent;
  let teacher;
  let studentToken;
  let otherStudentToken;
  let teacherToken;

  beforeEach(async () => {
    student = await createUser('student', 'Student One');
    otherStudent = await createUser('student', 'Student Two');
    teacher = await createUser('teacher', 'Teacher One');
    studentToken = await tokenFor(student);
    otherStudentToken = await tokenFor(otherStudent);
    teacherToken = await tokenFor(teacher);
  });

  test('a student cannot read another student’s doubt', async () => {
    const doubt = await createDoubt(otherStudent);
    const response = await request(app)
      .get(`/api/doubts/${doubt.id}`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(response.status).toBe(404);
  });

  test('only teachers can answer doubts', async () => {
    const doubt = await createDoubt(student);
    const studentResponse = await request(app)
      .post(`/api/doubts/${doubt.id}/answer`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ body: 'An answer from a student.' });
    expect(studentResponse.status).toBe(403);

    const teacherResponse = await request(app)
      .post(`/api/doubts/${doubt.id}/answer`)
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({ body: 'Trace the recursive call stack.' });
    expect(teacherResponse.status).toBe(200);
    expect(teacherResponse.body.doubt.status).toBe('answered');
  });

  test('only the owner can edit or delete open doubts', async () => {
    const owned = await createDoubt(student);
    const edit = await request(app)
      .patch(`/api/doubts/${owned.id}`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ title: 'Updated recursion question' });
    expect(edit.status).toBe(200);
    expect(edit.body.doubt.title).toBe('Updated recursion question');

    const otherOwnerEdit = await request(app)
      .patch(`/api/doubts/${owned.id}`)
      .set('Authorization', `Bearer ${otherStudentToken}`)
      .send({ title: 'Not my question' });
    expect(otherOwnerEdit.status).toBe(404);

    const otherOwnerDelete = await request(app)
      .delete(`/api/doubts/${owned.id}`)
      .set('Authorization', `Bearer ${otherStudentToken}`);
    expect(otherOwnerDelete.status).toBe(404);

    const nonOpen = await createDoubt(student, 'answered');
    const editAnswered = await request(app)
      .patch(`/api/doubts/${nonOpen.id}`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ title: 'Updated answered question' });
    expect(editAnswered.status).toBe(409);

    const deleteAnswered = await request(app)
      .delete(`/api/doubts/${nonOpen.id}`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(deleteAnswered.status).toBe(409);

    const deleteOpen = await request(app)
      .delete(`/api/doubts/${owned.id}`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(deleteOpen.status).toBe(204);
  });

  test('moves Open to Answered to Resolved and rejects invalid repeated transitions with 409', async () => {
    const doubt = await createDoubt(student);
    const answer = await request(app)
      .post(`/api/doubts/${doubt.id}/answer`)
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({ body: 'Start with the base case.' });
    expect(answer.status).toBe(200);
    expect(answer.body.doubt.status).toBe('answered');

    const answerAgain = await request(app)
      .post(`/api/doubts/${doubt.id}/answer`)
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({ body: 'Another answer.' });
    expect(answerAgain.status).toBe(409);

    const resolve = await request(app)
      .patch(`/api/doubts/${doubt.id}/resolve`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({});
    expect(resolve.status).toBe(200);
    expect(resolve.body.doubt.status).toBe('resolved');

    const resolveAgain = await request(app)
      .patch(`/api/doubts/${doubt.id}/resolve`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({});
    expect(resolveAgain.status).toBe(409);
  });

  test('returns validation errors for invalid doubt and answer input', async () => {
    const invalidCreate = await request(app)
      .post('/api/doubts')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ title: 'bad', description: 'short', subject: '' });
    expect(invalidCreate.status).toBe(400);

    const malformedId = await request(app)
      .get('/api/doubts/not-an-object-id')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(malformedId.status).toBe(400);

    const doubt = await createDoubt(student);
    const invalidAnswer = await request(app)
      .post(`/api/doubts/${doubt.id}/answer`)
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({ body: '   ' });
    expect(invalidAnswer.status).toBe(400);
  });
});
