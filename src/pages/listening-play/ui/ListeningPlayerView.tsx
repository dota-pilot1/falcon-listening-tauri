import { useEffect, useMemo, useRef, useState } from "react";
import { CircleAlert, Headphones, Loader2, Pause, Play, SkipBack, SkipForward } from "lucide-react";
import { Button } from "../../../shared/ui/Button";
import { fetchListeningDetail, fetchListeningList, fetchTurnSpeech } from "../../../entities/listening/api/listeningApi";
import type { ListeningPlayDetail, ListeningPlayItem } from "../../../entities/listening/model/types";

const TTS_VOICES = ["alloy", "echo", "fable", "onyx", "nova", "shimmer"] as const;

function voiceMapFor(detail: ListeningPlayDetail): Map<string, string> {
  const map = new Map<string, string>();
  let next = 0;
  for (const turn of detail.turns) {
    const speaker = turn.speaker ?? "__narrator__";
    if (!map.has(speaker)) {
      map.set(speaker, TTS_VOICES[next % TTS_VOICES.length]);
      next += 1;
    }
  }
  return map;
}

export function ListeningPlayerView({ apiUrl, token }: { apiUrl: string; token: string }) {
  const [items, setItems] = useState<ListeningPlayItem[]>([]);
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState("");

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<ListeningPlayDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");

  const [currentTurn, setCurrentTurn] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [turnLoading, setTurnLoading] = useState(false);
  const [playbackError, setPlaybackError] = useState("");

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioCacheRef = useRef<Map<number, string>>(new Map());

  useEffect(() => {
    if (!audioRef.current) audioRef.current = new Audio();
  }, []);

  useEffect(() => {
    let cancelled = false;
    setListLoading(true);
    setListError("");
    fetchListeningList(apiUrl, token)
      .then((data) => {
        if (!cancelled) setItems(data);
      })
      .catch((err) => {
        if (!cancelled) setListError(err instanceof Error ? err.message : "듣기 자료를 불러오지 못했습니다.");
      })
      .finally(() => {
        if (!cancelled) setListLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [apiUrl, token]);

  const openScript = (id: string) => {
    setSelectedId(id);
    setDetail(null);
    setDetailError("");
    setCurrentTurn(0);
    setIsPlaying(false);
    audioCacheRef.current.forEach((url) => URL.revokeObjectURL(url));
    audioCacheRef.current = new Map();
    setDetailLoading(true);
    fetchListeningDetail(apiUrl, token, id)
      .then(setDetail)
      .catch((err) => setDetailError(err instanceof Error ? err.message : "듣기 자료를 불러오지 못했습니다."))
      .finally(() => setDetailLoading(false));
  };

  const backToList = () => {
    audioRef.current?.pause();
    setIsPlaying(false);
    setSelectedId(null);
    setDetail(null);
  };

  const voiceMap = useMemo(() => (detail ? voiceMapFor(detail) : new Map<string, string>()), [detail]);

  const playTurn = async (index: number) => {
    if (!detail) return;
    const turn = detail.turns[index];
    if (!turn) {
      setIsPlaying(false);
      return;
    }
    const audio = audioRef.current;
    if (!audio) return;

    setCurrentTurn(index);
    setPlaybackError("");
    setTurnLoading(true);
    try {
      let url = audioCacheRef.current.get(index);
      if (!url) {
        const voice = voiceMap.get(turn.speaker ?? "__narrator__") ?? TTS_VOICES[0];
        const blob = await fetchTurnSpeech(apiUrl, token, turn.englishLine, voice);
        url = URL.createObjectURL(blob);
        audioCacheRef.current.set(index, url);
      }
      audio.src = url;
      await audio.play();
      setIsPlaying(true);
    } catch (err) {
      setIsPlaying(false);
      setPlaybackError(err instanceof Error ? err.message : "음성 재생에 실패했습니다.");
    } finally {
      setTurnLoading(false);
    }
  };

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const handleEnded = () => {
      setIsPlaying((wasPlaying) => {
        if (wasPlaying) void playTurn(currentTurn + 1);
        return false;
      });
    };
    audio.addEventListener("ended", handleEnded);
    return () => audio.removeEventListener("ended", handleEnded);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentTurn, detail, voiceMap]);

  useEffect(() => {
    return () => {
      audioCacheRef.current.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  const togglePlayPause = () => {
    const audio = audioRef.current;
    if (!detail) return;
    if (isPlaying) {
      audio?.pause();
      setIsPlaying(false);
      return;
    }
    void playTurn(currentTurn);
  };

  if (!selectedId) {
    return (
      <section className="falcon-view">
        <div className="falcon-inner">
          <header className="falcon-page-head">
            <div>
              <h1>듣기 자료</h1>
              <p>대화·문장 대본을 화자별 음성으로 들으며 학습합니다.</p>
            </div>
          </header>

          {listLoading && (
            <div className="flex items-center gap-2 rounded-xl border border-zinc-200 bg-white p-6 text-sm font-bold text-zinc-600">
              <Loader2 className="spin" size={18} /> 불러오는 중...
            </div>
          )}
          {!listLoading && listError && (
            <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-6 text-sm font-bold text-red-700">
              <CircleAlert size={18} /> {listError}
            </div>
          )}
          {!listLoading && !listError && items.length === 0 && (
            <div className="rounded-xl border border-dashed border-zinc-300 bg-white p-8 text-center text-sm font-bold text-zinc-500">
              아직 등록된 듣기 자료가 없습니다.
            </div>
          )}
          {!listLoading && !listError && items.length > 0 && (
            <div className="grid gap-3 sm:grid-cols-2">
              {items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => openScript(item.id)}
                  className="flex flex-col gap-2 rounded-xl border border-zinc-200 bg-white p-5 text-left transition-colors hover:border-zinc-400"
                >
                  <div className="flex items-center gap-2 text-zinc-400">
                    <Headphones size={16} />
                    <span className="text-xs font-bold">{item.level} · {item.turnCount}턴</span>
                  </div>
                  <strong className="text-base font-black text-zinc-900">{item.title}</strong>
                  <span className="text-xs text-zinc-500">{item.wordCount.toLocaleString()} words</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>
    );
  }

  return (
    <section className="falcon-view">
      <div className="falcon-inner">
        <header className="falcon-page-head">
          <div>
            <button type="button" onClick={backToList} className="mb-2 text-xs font-bold text-zinc-500 hover:text-zinc-800">
              ← 목록으로
            </button>
            <h1>{detail?.title ?? "듣기 자료"}</h1>
            <p>화자를 눌러 개별 재생하거나, 재생 버튼으로 처음부터 이어 들으세요.</p>
          </div>
        </header>

        {detailLoading && (
          <div className="flex items-center gap-2 rounded-xl border border-zinc-200 bg-white p-6 text-sm font-bold text-zinc-600">
            <Loader2 className="spin" size={18} /> 불러오는 중...
          </div>
        )}
        {!detailLoading && detailError && (
          <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-6 text-sm font-bold text-red-700">
            <CircleAlert size={18} /> {detailError}
          </div>
        )}

        {!detailLoading && detail && (
          <div className="mx-auto flex max-w-2xl flex-col gap-4">
            <div className="flex items-center justify-center gap-3 rounded-xl border border-zinc-200 bg-white p-4">
              <Button type="button" variant="outline" size="icon" onClick={() => void playTurn(Math.max(0, currentTurn - 1))}>
                <SkipBack size={16} />
              </Button>
              <Button type="button" onClick={togglePlayPause} className="h-11 w-11 rounded-full p-0">
                {turnLoading ? <Loader2 className="spin" size={18} /> : isPlaying ? <Pause size={18} /> : <Play size={18} />}
              </Button>
              <Button type="button" variant="outline" size="icon" onClick={() => void playTurn(currentTurn + 1)}>
                <SkipForward size={16} />
              </Button>
            </div>

            {playbackError && (
              <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-bold text-red-700">
                <CircleAlert size={15} /> {playbackError}
              </div>
            )}

            <div className="flex flex-col gap-2">
              {detail.turns.map((turn) => (
                <button
                  key={turn.index}
                  type="button"
                  onClick={() => void playTurn(turn.index)}
                  className={`rounded-xl border p-4 text-left transition-colors ${
                    turn.index === currentTurn
                      ? "border-zinc-900 bg-zinc-900 text-white"
                      : "border-zinc-200 bg-white hover:border-zinc-400"
                  }`}
                >
                  {turn.speaker && (
                    <span className={`mb-1 block text-xs font-bold ${turn.index === currentTurn ? "text-zinc-300" : "text-zinc-400"}`}>
                      {turn.speaker}
                    </span>
                  )}
                  <p className="text-sm font-bold">{turn.englishLine}</p>
                  {turn.koreanLine && (
                    <p className={`mt-1 text-xs ${turn.index === currentTurn ? "text-zinc-300" : "text-zinc-500"}`}>{turn.koreanLine}</p>
                  )}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
