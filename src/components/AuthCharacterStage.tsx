"use client";

import { useEffect, useState } from "react";
import threeConfig from "@/src/data/three.json";

export type ActiveField = "email" | "password" | null;

const SHAKE_DURATION_MS = 800;
const PASSWORD_TURN_DURATION_MS = 600;

function getCharacterClipPath(
  characterId: string,
  pull: number,
  width: number,
  height: number,
) {
  if (characterId === "yellow") {
    const center = width / 2 + pull * 6;
    const halfWidth = width * (0.24 + Math.abs(pull) * 0.06);
    const topLeft = center - halfWidth;
    const topRight = center + halfWidth;
    const topRadius = 8;

    return `path("M ${topLeft + topRadius} 0 L ${topRight - topRadius} 0 Q ${topRight} 0 ${topRight + topRadius} ${topRadius} L ${width - 2} ${height - 12} Q ${width} ${height} ${width - 12} ${height} L 12 ${height} Q 0 ${height} 2 ${height - 12} L ${topLeft - topRadius} ${topRadius} Q ${topLeft} 0 ${topLeft + topRadius} 0 Z")`;
  }

  if (characterId === "orange") {
    const pullOffset = pull * width * 0.02;
    const inset = 1;
    const radius = Math.min(
      width / 2 - inset - Math.abs(pullOffset),
      height - inset * 2,
    );
    const arcHeight = Math.min(radius * 1.25, height - inset * 2);
    const center = width / 2 + pullOffset;
    const left = center - radius;
    const right = center + radius;
    const arcY = arcHeight + inset;

    return `path("M ${left} ${height} L ${left} ${arcY} A ${radius} ${arcHeight} 0 0 1 ${right} ${arcY} L ${right} ${height} Z")`;
  }

  const center = width / 2 + pull * width * 0.03;
  const halfWidth = width * (0.28 + Math.abs(pull) * 0.07);
  const left = center - halfWidth;
  const right = center + halfWidth;
  const radius = Math.min(10, width * 0.12);
  const bottomRadius = Math.min(12, width * 0.14, height * 0.12);

  return `path("M ${left + radius} 0 L ${right - radius} 0 Q ${right} 0 ${right + radius} ${radius} L ${width} ${height - bottomRadius} Q ${width} ${height} ${width - bottomRadius} ${height} L ${bottomRadius} ${height} Q 0 ${height} 0 ${height - bottomRadius} L ${left - radius} ${radius} Q ${left} 0 ${left + radius} 0 Z")`;
}

function CharacterMouth({
  characterId,
  color,
  isSad,
}: {
  characterId: string;
  color: string;
  isSad: boolean;
}) {
  return (
    <svg
      aria-hidden="true"
      className="absolute left-1/2 top-full mt-0.5 h-3 w-[18px] -translate-x-1/2 overflow-visible"
      viewBox="0 0 18 12"
    >
      {isSad && (
        <path
          d="M2 9 C5 3 13 3 16 9"
          fill="none"
          stroke={color}
          strokeLinecap="round"
          strokeWidth="2"
        />
      )}
      {!isSad && characterId === "purple" && (
        <path
          d="M2 2.5 C5 10 13 10 16 2.5"
          fill="none"
          stroke={color}
          strokeLinecap="round"
          strokeWidth="2"
        />
      )}
      {!isSad && characterId === "black" && (
        <>
          <ellipse cx="9" cy="5.5" rx="4" ry="5" fill={color} />
          <path
            d="M5.5 7.5 Q9 10.5 12.5 7.5"
            fill="none"
            stroke="#111827"
            strokeLinecap="round"
            strokeWidth="1.5"
          />
        </>
      )}
      {!isSad && characterId === "orange" && (
        <path
          d="M2 3 C4 8 6 0 9 4 S14 8 16 3"
          fill="none"
          stroke={color}
          strokeLinecap="round"
          strokeWidth="2"
        />
      )}
      {!isSad && characterId === "yellow" && (
        <ellipse
          cx="9"
          cy="5.5"
          rx="3.2"
          ry="4"
          fill="none"
          stroke={color}
          strokeWidth="2"
        />
      )}
    </svg>
  );
}

interface AuthCharacterStageProps {
  activeField: ActiveField;
  showPassword: boolean;
  emailLength: number;
  passwordLength: number;
  shakeTrigger: number;
}

export function AuthCharacterStage({
  activeField,
  showPassword,
  emailLength,
  passwordLength,
  shakeTrigger,
}: AuthCharacterStageProps) {
  const { maxLookX, maxLookY } = threeConfig.stage;
  const [isShaking, setIsShaking] = useState(false);
  const [isEntering, setIsEntering] = useState(true);
  const [mousePosition, setMousePosition] = useState<{
    x: number;
    y: number;
  } | null>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setIsEntering(false);
      return;
    }

    const timer = window.setTimeout(() => setIsEntering(false), 1500);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (shakeTrigger === 0) return;

    setIsShaking(true);
    const timer = window.setTimeout(() => {
      setIsShaking(false);
    }, SHAKE_DURATION_MS);

    return () => window.clearTimeout(timer);
  }, [shakeTrigger]);

  useEffect(() => {
    const handleMouseMove = (event: MouseEvent) => {
      setMousePosition({
        x: event.clientX / window.innerWidth,
        y: event.clientY / window.innerHeight,
      });
    };

    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  // Tính góc/độ dịch mắt theo độ dài ký tự đang gõ
  const activeLength =
    activeField === "email"
      ? emailLength
      : activeField === "password"
        ? passwordLength
        : 0;

  const progress = Math.min(activeLength / 24, 1);
  const lookX =
    activeField === "password"
      ? -maxLookX
      : mousePosition
        ? Math.round((mousePosition.x - 0.5) * 2 * maxLookX)
        : activeField === null
          ? 0
          : Math.round((progress - 0.5) * 2 * maxLookX);
  const lookY =
    activeField === "password"
      ? 0
      : mousePosition
        ? Math.round((mousePosition.y - 0.5) * 2 * maxLookY)
        : activeField === "email"
          ? 3
          : 0;
  const horizontalPull = Math.max(-1, Math.min(1, lookX / maxLookX));

  const isPeeking = activeField === "password" && showPassword;
  const isTurningAway =
    (activeField === "password" || (showPassword && activeField === null)) &&
    !isShaking;
  const gazeTransitionDuration = activeField === "password" ? 300 : 150;
  const faceStyle = {
    opacity: isTurningAway ? 0 : 1,
    transition: `transform ${gazeTransitionDuration}ms ease-in-out, opacity ${PASSWORD_TURN_DURATION_MS}ms ease-in-out`,
  };
  const turnStyle = {
    rotate: isTurningAway ? "y 180deg" : "y 0deg",
    transition: `left ${PASSWORD_TURN_DURATION_MS}ms ease-in-out, rotate ${PASSWORD_TURN_DURATION_MS}ms ease-in-out`,
  };

  return (
    <div
      className="relative hidden min-h-[300px] flex-col items-center justify-end overflow-hidden px-6 pt-10 lg:flex lg:min-h-[540px]"
    >
      <style>{`
        @keyframes characterHeadShake {
          0%, 100% { translate: 0 0; rotate: 0deg; }
          20% { translate: -4px 0; rotate: var(--shake-angle, -10deg); }
          40% { translate: 4px 0; rotate: calc(var(--shake-angle, -10deg) * -1); }
          60% { translate: -3px 0; rotate: calc(var(--shake-angle, -10deg) * 0.7); }
          80% { translate: 3px 0; rotate: calc(var(--shake-angle, -10deg) * -0.7); }
        }
        @keyframes purpleEntrance {
          0% { opacity: 0; transform: translate(-380px, 24px) rotate(-540deg) scale(.12); }
          68% { opacity: 1; transform: translate(18px, -4px) rotate(16deg) scale(1.08); }
          100% { opacity: 1; transform: translate(0, 0) rotate(0) scale(1); }
        }
        @keyframes orangeEntrance {
          0% { opacity: 0; transform: translateY(-360px) rotateX(72deg) scale(.24); }
          70% { opacity: 1; transform: translateY(16px) rotateX(0) scale(1.08); }
          100% { opacity: 1; transform: translateY(0) rotateX(0) scale(1); }
        }
        @keyframes blackEntrance {
          0% { opacity: 0; transform: translateY(-520px) rotate(260deg) scale(.78); }
          70% { opacity: 1; transform: translateY(18px) rotate(0) scale(1.03); }
          86% { transform: translateY(-7px) rotate(0) scale(1); }
          100% { opacity: 1; transform: translateY(0) rotate(0) scale(1); }
        }
        @keyframes yellowEntrance {
          0% {
            opacity: 0;
            transform: translate(70px, 110px) rotate(-35deg) scale(.12);
          }
          100% {
            opacity: 1;
            transform: translate(0, 0) rotate(0) scale(1);
          }
        }
      `}</style>

      <div
        className="relative h-[320px] w-full max-w-[420px] lg:mb-[56px]"
        style={{ perspective: "800px" }}
      >
        {threeConfig.characters.map((char) => {
          const baseStyle = {
            width: `${char.width}px`,
            height: `${char.height}px`,
            zIndex: char.zIndex,
            position: "absolute" as const,
            left: isTurningAway ? "calc(50% + 38px)" : "calc(50% + 50px)",
            bottom: 0,
            marginLeft:
              char.id === "purple"
                ? "-155px"
                : char.id === "black"
                  ? "-100px"
                  : char.id === "orange"
                    ? "-134px"
                    : "-74px",
          };
          const bodyStyle = {
            backgroundColor: char.color,
            clipPath: getCharacterClipPath(
              char.id,
              horizontalPull,
              char.width,
              char.height,
            ),
          };

          const animationStyle = isEntering && !isShaking
            ? {
                animation: `${
                  char.id === "purple"
                    ? "purpleEntrance 1.35s cubic-bezier(.2,.8,.2,1) both"
                    : char.id === "orange"
                      ? "orangeEntrance 1.2s cubic-bezier(.2,.8,.2,1) both"
                      : char.id === "black"
                        ? "blackEntrance 1.4s cubic-bezier(.2,.8,.2,1) both"
                        : "yellowEntrance 1s cubic-bezier(.2,.8,.2,1) both"
                }`,
              }
            : {};
          const headShakeStyle = isShaking
            ? ({
                "--shake-angle": `${char.errorShakeAngle}deg`,
                animation: `characterHeadShake ${SHAKE_DURATION_MS}ms ease-in-out`,
              } as React.CSSProperties)
            : {};

          if (char.id === "purple") {
            return (
              <div
                key={char.id}
                style={{
                  ...baseStyle,
                  ...animationStyle,
                  ...turnStyle,
                }}
                className="flex flex-col items-center rounded-t-2xl pt-7 transition-all duration-200 ease-out"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-0 transition-[clip-path] duration-300 ease-out"
                  style={bodyStyle}
                />
                <div
                  className="relative z-10 flex items-center gap-3"
                  style={{
                    ...headShakeStyle,
                    ...faceStyle,
                    transform: `translate(${lookX - 18}px, ${lookY}px)`,
                  }}
                >
                  {isPeeking ? (
                    <>
                      <span
                        className="h-0.5 w-2.5"
                        style={{ backgroundColor: char.eyeColor }}
                      />
                      <span
                        className="h-0.5 w-2.5"
                        style={{ backgroundColor: char.eyeColor }}
                      />
                    </>
                  ) : (
                    <>
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: char.eyeColor }}
                      />
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: char.eyeColor }}
                      />
                    </>
                  )}
                  <CharacterMouth
                    characterId={char.id}
                    color={char.eyeColor}
                    isSad={isShaking}
                  />
                </div>
              </div>
            );
          }

          if (char.id === "black") {
            return (
              <div
                key={char.id}
                style={{
                  ...baseStyle,
                  ...animationStyle,
                  ...turnStyle,
                }}
                className="flex flex-col items-center rounded-t-xl pt-6 transition-all duration-200 ease-out"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-0 transition-[clip-path] duration-300 ease-out"
                  style={bodyStyle}
                />
                <div
                  className="relative z-10 flex items-center gap-2.5"
                  style={{
                    ...headShakeStyle,
                    ...faceStyle,
                    transform: `translate(${lookX}px, ${lookY}px)`,
                  }}
                >
                  {isPeeking ? (
                    <>
                      <span
                        className="h-0.5 w-2"
                        style={{ backgroundColor: char.eyeColor }}
                      />
                      <span
                        className="h-0.5 w-2"
                        style={{ backgroundColor: char.eyeColor }}
                      />
                    </>
                  ) : (
                    <>
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: char.eyeColor }}
                      />
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: char.eyeColor }}
                      />
                    </>
                  )}
                  <CharacterMouth
                    characterId={char.id}
                    color={char.eyeColor}
                    isSad={isShaking}
                  />
                </div>
              </div>
            );
          }

          if (char.id === "yellow") {
            return (
              <div
                key={char.id}
                style={{
                  ...baseStyle,
                  ...animationStyle,
                  ...turnStyle,
                }}
                className="flex flex-col items-center rounded-full pt-5 transition-all duration-200 ease-out"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-0 transition-[clip-path] duration-300 ease-out"
                  style={bodyStyle}
                />
                <div
                  className="relative z-10 flex items-center gap-2"
                  style={{
                    ...headShakeStyle,
                    ...faceStyle,
                    transform: `translate(${lookX}px, ${lookY}px)`,
                  }}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: char.eyeColor }}
                  />
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: char.eyeColor }}
                  />
                  <CharacterMouth
                    characterId={char.id}
                    color={char.eyeColor}
                    isSad={isShaking}
                  />
                </div>
              </div>
            );
          }

          // Khối bán nguyệt cam ở phía trước
          return (
            <div
              key={char.id}
              style={{
                ...baseStyle,
                ...animationStyle,
                ...turnStyle,
              }}
              className="flex flex-col items-center justify-center rounded-t-full pt-5 transition-all duration-200 ease-out"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-0 transition-[clip-path] duration-300 ease-out"
                style={bodyStyle}
              />
              <div
                className="relative z-10 flex items-center gap-4"
                style={{
                  ...headShakeStyle,
                  ...faceStyle,
                  transform: `translate(${lookX}px, ${lookY}px)`,
                }}
              >
                {isPeeking ? (
                  <>
                    <span
                      className="h-0.5 w-3"
                      style={{ backgroundColor: char.eyeColor }}
                    />
                    <span
                      className="h-0.5 w-3"
                      style={{ backgroundColor: char.eyeColor }}
                    />
                  </>
                ) : (
                  <>
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: char.eyeColor }}
                    />
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: char.eyeColor }}
                    />
                  </>
                )}
                <CharacterMouth
                  characterId={char.id}
                  color={char.eyeColor}
                  isSad={isShaking}
                />
              </div>
            </div>
          );
        })}
      </div>

    </div>
  );
}
