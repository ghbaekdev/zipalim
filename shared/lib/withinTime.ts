/** 정한 시간 안에 오지 않으면 기다리지 않고 null을 준다. 없어도 되는 값에만 쓴다. */
export async function withinTime<T>(value: Promise<T>, ms: number): Promise<T | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<null>((resolve) => {
    timer = setTimeout(() => resolve(null), ms);
  });
  try {
    return await Promise.race([value, late]);
  } finally {
    clearTimeout(timer);
  }
}
