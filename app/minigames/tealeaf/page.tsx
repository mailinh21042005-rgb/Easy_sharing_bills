
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";

const ASSET_BASE = "/minigames/tealeaf/";

interface Card {
  name: string;
  meaning: string;
  image: string;
}

export default function TeaLeaf() {
  const [cards, setCards] = useState<Card[]>([]);
  const [selectedCard, setSelectedCard] = useState<Card | null>(null);
  const [error, setError] = useState("");
  const [isShuffling, setIsShuffling] = useState(false);

  const shuffleTimerRef = useRef<number | null>(null);
  const shuffleAudioRef = useRef<HTMLAudioElement | null>(null);
  const magicAudioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
  const shuffleAudio = new Audio(`${ASSET_BASE}sounds/shuffle.wav`);
  const magicAudio = new Audio(`${ASSET_BASE}sounds/magic.wav`);

  shuffleAudio.loop = true;
  shuffleAudio.volume = 0.5;
  magicAudio.volume = 0.7;

  shuffleAudioRef.current = shuffleAudio;
  magicAudioRef.current = magicAudio;

  return () => {
    shuffleAudio.pause();
    magicAudio.pause();
    shuffleAudioRef.current = null;
    magicAudioRef.current = null;
  };
}, []);

  useEffect(() => {
    const controller = new AbortController();

    async function loadCards() {
      try {
        const response = await fetch(`${ASSET_BASE}DATA.txt`, {
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error("Không tải được dữ liệu bộ bài.");
        }

        const text = await response.text();

        const parsedCards = text
          .split(/\r?\n/)
          .filter((line) => line.trim())
          .map((line, index) => {
            const parts = line.split("|").map((part) => part.trim());

            if (parts.length !== 3 || parts.some((part) => !part)) {
              throw new Error(
                `Dữ liệu dòng ${index + 1} không hợp lệ.`
              );
            }

            const [name, meaning, image] = parts;

            return {
              name,
              meaning,
              image: `${ASSET_BASE}${image}`,
            };
          });

        if (parsedCards.length === 0) {
          throw new Error("Bộ bài chưa có dữ liệu.");
        }

        if (!controller.signal.aborted) {
          setCards(parsedCards);
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(
            err instanceof Error
              ? err.message
              : "Có lỗi khi tải bộ bài."
          );
        }
      }
    }

    loadCards();

    return () => controller.abort();
  }, []);

  useEffect(() => {
    return () => {
      if (shuffleTimerRef.current !== null) {
        window.clearInterval(shuffleTimerRef.current);
        shuffleTimerRef.current = null;
      }
    };
  }, []);

  function pickRandomCard() {
    const index = Math.floor(Math.random() * cards.length);
    return cards[index] ?? null;
  }

  
function drawCard() {
  if (cards.length === 0) return;

  // Đang xáo: dừng và hiển thị kết quả.
  if (shuffleTimerRef.current !== null) {
    window.clearInterval(shuffleTimerRef.current);
    shuffleTimerRef.current = null;

    shuffleAudioRef.current?.pause();

    if (magicAudioRef.current) {
      magicAudioRef.current.currentTime = 0;
      magicAudioRef.current.play().catch(console.warn);
    }

    setIsShuffling(false);
    setSelectedCard(pickRandomCard());
    return;
  }

  // Bắt đầu xáo bài.
  magicAudioRef.current?.pause();

  if (shuffleAudioRef.current) {
    shuffleAudioRef.current.currentTime = 0;
    shuffleAudioRef.current.play().catch(console.warn);
  }

  setIsShuffling(true);
  setSelectedCard(pickRandomCard());

  shuffleTimerRef.current = window.setInterval(() => {
    setSelectedCard(pickRandomCard());
  }, 100);
}

  return (
      <section className="mx-auto max-w-3xl px-6 py-8 text-center">
        <h1 className="text-3xl font-bold text-[var(--primary)]">
          Bốc bài
        </h1>

        {error ? (
          <p role="alert" className="mt-4 text-[var(--text)]">
            {error}
          </p>
        ) : (
          <p className="mt-4 text-[var(--text-muted)]">
            {cards.length > 0
              ? `Bộ bài gồm ${cards.length} lá.`
              : "Đang tải bộ bài..."}
          </p>
        )}

        <button
          type="button"
          onClick={drawCard}
          disabled={cards.length === 0}
          className="mt-6 min-h-11 cursor-pointer rounded-xl
                     bg-[var(--primary)] px-6 py-3 font-semibold
                     text-[var(--primary-text)]
                     disabled:cursor-wait disabled:opacity-50"
        >
          {isShuffling
            ? "Dừng và xem kết quả"
            : selectedCard
              ? "Xáo lại"
              : "Xáo bài"}
        </button>

        <div
          aria-live="polite"
          aria-busy={isShuffling}
          className="mt-8"
        >
          {selectedCard && (
            <article className="rounded-3xl border border-[var(--border)]
                                bg-[var(--surface)] p-6">
              <Image
                src={selectedCard.image}
                alt={selectedCard.name}
                width={224}
                height={224}
                unoptimized
                className="mx-auto h-56 w-56 max-w-full object-contain"
              />

              {isShuffling ? (
                <p className="mt-4 text-[var(--text-muted)]">
                  Đang xáo bài… Bấm dừng để xem kết quả.
                </p>
              ) : (
                <>
                  <h2 className="mt-4 text-xl font-semibold text-[var(--text)]">
                    {selectedCard.name}
                  </h2>

                  <p className="mt-3 leading-relaxed text-[var(--text-muted)]">
                    {selectedCard.meaning}
                  </p>
                </>
              )}
            </article>
          )}
        </div>

        <Link
          href="/minigames"
          className="mt-8 inline-block text-[var(--primary)] underline"
        >
          Quay về danh sách game
        </Link>
      </section>
  );
}
