globalThis.fetch = async (url, init) => {
  const target = String(url);
  if (target.endsWith('/v1/images/tasks')) {
    const received = init?.body ? JSON.parse(String(init.body)) : {};
    return new Response(
      JSON.stringify({
        data: {
          id: 'task_0123456789abcdef0123456789abcdef',
          status: 'queued',
          received,
        },
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    );
  }
  return new Response(
    JSON.stringify({
      data: {
        id: 'task_0123456789abcdef0123456789abcdef',
        status: 'succeeded',
        output: {
          media: [{ url: 'https://cdn.beatapi.io/mock/mj-1.png' }],
          data: { follow_ups: ['variation', 'upscale', 'reroll'] },
        },
      },
    }),
    { status: 200, headers: { 'Content-Type': 'application/json' } },
  );
};
