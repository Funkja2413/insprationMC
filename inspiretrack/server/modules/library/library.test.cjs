const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { createRequire } = require('node:module');
const fromServer = createRequire(require.resolve('../../../dist/server/main.js'));
fromServer('reflect-metadata');
const { ConflictException, ForbiddenException, UnauthorizedException, ValidationPipe } = fromServer('@nestjs/common');
const { drizzle } = fromServer('drizzle-orm/pg-proxy');
const { starActor, librarySession } = fromServer('./modules/library/library-session.js');
const { LibraryController } = fromServer('./modules/library/library.controller.js');
const { LibraryService } = fromServer('./modules/library/library.service.js');
const { SetLibraryStarDto, SaveLibraryFoldersDto } = fromServer('./modules/library/library.dto.js');

test('public sessions and marker access use the server identity and role', () => {
  const userId = '9138472938472938472';
  assert.deepEqual(librarySession(), { loggedIn: false, canStar: false, user: null });
  assert.throws(() => starActor({ isSystemAccount: true, userId, roles: ['case_marker'] }), UnauthorizedException);
  for (const roles of [undefined, [], ['viewer']]) {
    assert.deepEqual(librarySession({ userId, userName: '测试成员', roles }), {
      loggedIn: true, canStar: false, user: { userId, name: '测试成员' },
    });
    assert.throws(() => starActor({ userId, roles }), ForbiddenException);
  }
  assert.equal(starActor({ userId, roles: ['case_marker'] }), userId);
});

test('a member cannot assign a star to a user named in the request body', async () => {
  const dto = { caseId: 'case', active: true, requestId: randomUUID(), actor: 'another-user' };
  const calls = [];
  const controller = new LibraryController({ setStar: async (actor) => { calls.push(actor); return {}; } });
  const req = { userContext: { userId: '191', roles: ['case_marker'] } };
  await controller.star(req, dto);
  assert.deepEqual(calls, ['191']);
  await assert.rejects(controller.star({ userContext: {} }, dto), UnauthorizedException);
  assert.deepEqual(calls, ['191']);
});

test('the write DTO retains false and rejects string booleans with the platform validation settings', async () => {
  const pipe = new ValidationPipe({ transform: true, transformOptions: { enableImplicitConversion: true } });
  const params = { type: 'body', metatype: SetLibraryStarDto };
  const body = { caseId: 'a', active: false, requestId: randomUUID() };
  assert.equal((await pipe.transform(body, params)).active, false);
  await assert.rejects(pipe.transform({ ...body, active: 'false' }, params));
  await assert.rejects(pipe.transform({ ...body, caseId: 5 }, params));
  await assert.rejects(pipe.transform({ ...body, requestId: '' }, params));
});

test('a repeated request returns current state and cannot reuse its ID for another action', async () => {
  const input = { caseId: 'a', active: true, requestId: randomUUID() };
  const current = { id: 'a', starCount: 1, starredByMe: false, starUserIds: ['192'] };
  let insertAttempts = 0;
  const service = new LibraryService(drizzle(async (query) => {
    if (query.startsWith('select') && query.includes('from "library_case"')) return { rows: [['a']] };
    if (query.startsWith('insert')) {
      assert.match(query, /on conflict do nothing/);
      insertAttempts++;
      return { rows: [] };
    }
    assert.match(query, /from "library_star_event"/);
    return { rows: [[input.caseId, input.active]] };
  }));
  service.listCases = async () => [current];
  assert.deepEqual(await service.setStar('191', input), current);
  await assert.rejects(service.setStar('191', { ...input, active: false }), ConflictException);
  assert.equal(insertAttempts, 2);
});

test('star and withdrawal for two members write only the requesting member’s identity', async () => {
  const firstId = '90071992547409931';
  const secondId = '90071992547409932';
  const inserts = [];
  const service = new LibraryService(drizzle(async (query, params) => {
    if (query.startsWith('select') && query.includes('from "library_case"')) return { rows: [['case']] };
    assert.match(query, /^insert into "library_star_event"/);
    const [caseId, actor, active, requestId] = params;
    inserts.push({ caseId, actor, active });
    return { rows: [[requestId]] };
  }));
  service.listCases = async () => [{ id: 'case' }];
  for (const [actor, active] of [[firstId, true], [secondId, true], [firstId, false]]) {
    await service.setStar(actor, { caseId: 'case', active, requestId: randomUUID(), actor: secondId });
  }
  assert.deepEqual(inserts, [
    { caseId: 'case', actor: firstId, active: true },
    { caseId: 'case', actor: secondId, active: true },
    { caseId: 'case', actor: firstId, active: false },
  ]);
});

test('each case exposes its latest star time and members and personalizes only starredByMe', async () => {
  const firstId = '90071992547409931';
  const secondId = '90071992547409932';
  let content = {
    id: 'case', collection: 'marketing', category: 'simulation', technology: 'technology',
    categoryLabel: '经营模拟玩法', technologyLabel: '通信品牌',
  };
  const latestStarredAt = new Date('2026-11-30T06:30:00Z');
  const myStarredAt = new Date('2026-11-29T06:30:00Z');
  let summary = { starCount: 2, starUserIds: [firstId, secondId], latestStarredAt };
  const query = {
    from() { return this; },
    leftJoin() { return this; },
    where() { return this; },
    orderBy() { return [{ project: content, ...summary }]; },
  };
  let personalEvents = [{ caseId: 'case', active: true, createdAt: myStarredAt }];
  const eventsQuery = {
    from() { return this; }, where() { return this; }, orderBy() { return personalEvents; },
  };
  const service = new LibraryService({ select: (fields) => fields.caseId ? eventsQuery : query });
  const [anonymous] = await service.listCases();
  assert.deepEqual(anonymous, { ...content, ...summary, createdAt: null, myStarredAt: null, latestStarredAt: latestStarredAt.toISOString(), starredByMe: false });
  for (const member of [firstId, secondId]) {
    const [project] = await service.listCases(member);
    assert.deepEqual(project, { ...content, ...summary, createdAt: null, myStarredAt: myStarredAt.toISOString(), latestStarredAt: latestStarredAt.toISOString(), starredByMe: true });
  }
  summary = { starCount: 1, starUserIds: [secondId], latestStarredAt };
  personalEvents = [];
  assert.equal((await service.listCases(firstId))[0].starredByMe, false);
  assert.deepEqual((await service.listCases(secondId))[0], {
    ...content, ...summary, createdAt: null, myStarredAt: null, latestStarredAt: latestStarredAt.toISOString(), starredByMe: true,
  });
  summary = { starCount: null, starUserIds: null, latestStarredAt: null };
  assert.deepEqual((await service.listCases(firstId))[0], {
    ...content, createdAt: null, myStarredAt: null, starCount: 0, starUserIds: [], latestStarredAt: null, starredByMe: false,
  });
  for (const stored of ['interest', null, 'unrecognized']) {
    content = { id: 'case', collection: stored };
    assert.equal((await service.listCases())[0].collection, 'interest');
  }
});

test('personal folders use the signed-in user rather than a supplied owner', async () => {
  const calls = [];
  const controller = new LibraryController({
    listFolders: async (...args) => { calls.push(args); return []; },
    saveFolders: async (...args) => { calls.push(args); return args[2]; },
  });
  const req = { userContext: { userId: '90071992547409931', roles: ['case_marker'] } };
  const folder = { id: randomUUID(), name: '待复刻', caseIds: ['case'] };
  await controller.folders(req, 'interest');
  await controller.saveFolders(req, { collection: 'interest', folders: [folder], owner: 'other' });
  assert.deepEqual(calls, [
    ['90071992547409931', 'interest'],
    ['90071992547409931', 'interest', [folder]],
  ]);
  await assert.rejects(controller.folders({ userContext: {} }, 'interest'), UnauthorizedException);
  await assert.rejects(controller.folders(req, 'other'));
});

test('folder requests validate their nested structure and collection', async () => {
  const pipe = new ValidationPipe({ transform: true, transformOptions: { enableImplicitConversion: true } });
  const params = { type: 'body', metatype: SaveLibraryFoldersDto };
  const body = { collection: 'interest', folders: [{ id: randomUUID(), name: '待复刻', caseIds: ['case'] }] };
  assert.equal((await pipe.transform(body, params)).folders[0].name, '待复刻');
  await assert.rejects(pipe.transform({ ...body, collection: 'other' }, params));
  await assert.rejects(pipe.transform({ ...body, folders: [{ ...body.folders[0], id: 'bad' }] }, params));
  await assert.rejects(pipe.transform({ ...body, folders: [{ ...body.folders[0], caseIds: 'case' }] }, params));
});
