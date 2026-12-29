/** The outbox writer and store in memory (unit tests only): a source key is written once, as `skipDuplicates` does. */
export class InMemoryAnimalOutbox {
  rows: {
    id: string;
    sourceKey: string;
    topic: string;
    payload: Readonly<Record<string, string>>;
    processed: boolean;
  }[] = [];

  write(
    sourceKey: string,
    topic: string,
    payload: Readonly<Record<string, string>>,
  ): Promise<void> {
    if (!this.rows.some((row) => row.sourceKey === sourceKey)) {
      this.rows.push({
        id: `outbox-${this.rows.length + 1}`,
        sourceKey,
        topic,
        payload,
        processed: false,
      });
    }
    return Promise.resolve();
  }

  pending(topic: string) {
    return Promise.resolve(
      this.rows.filter((row) => row.topic === topic && !row.processed),
    );
  }

  complete(id: string): Promise<void> {
    this.rows = this.rows.map((row) =>
      row.id === id ? { ...row, processed: true } : row,
    );
    return Promise.resolve();
  }
}
