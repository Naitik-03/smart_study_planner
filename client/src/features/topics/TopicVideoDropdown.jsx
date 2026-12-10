import { useEffect, useState } from "react";
import { LuExternalLink, LuPlay, LuX } from "react-icons/lu";
import { getTopicVideos } from "../../api/topicApi.js";
import { Alert } from "../../components/common/Alert.jsx";
import { IconButton } from "../../components/common/IconButton.jsx";
import { getApiErrorMessage } from "../../utils/errorMessage.js";

export function TopicVideoDropdown({ topicId, topicName }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [data, setData] = useState(null);
  const [activeVideoId, setActiveVideoId] = useState(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    getTopicVideos(topicId)
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError(getApiErrorMessage(err, "Unable to load topic videos"));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [topicId]);

  return (
    <div className="nb-suggestions-box mt-3">
      {loading ? (
        <p className="text-[13px] font-medium text-[var(--muted)]">
          Loading YouTube video suggestions for {topicName}...
        </p>
      ) : error ? (
        <Alert message={error} />
      ) : (
        <div className="space-y-3">
          {data?.videos?.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <p className="text-[13px] font-bold text-[var(--ink)]">
                  Recommended YouTube Videos ({data.source})
                </p>
                {activeVideoId && (
                  <IconButton
                    icon={LuX}
                    label="Close video player"
                    variant="ghost"
                    onClick={() => setActiveVideoId(null)}
                  />
                )}
              </div>

              {activeVideoId && (
                <div className="aspect-video w-full overflow-hidden rounded-[10px] border-2 border-[var(--ink)] bg-[var(--board)]">
                  <iframe
                    src={`https://www.youtube.com/embed/${activeVideoId}`}
                    title={topicName}
                    className="h-full w-full"
                    allowFullScreen
                  />
                </div>
              )}

              <div className="grid gap-2.5 md:grid-cols-2">
                {data.videos.map((video) => (
                  <div
                    key={video.videoId}
                    className="flex gap-3 rounded-[10px] border-2 border-[var(--ink)] bg-[#FFFDF6] p-2.5"
                  >
                    {video.thumbnailUrl && (
                      <img
                        src={video.thumbnailUrl}
                        alt={video.title}
                        className="h-16 w-24 shrink-0 rounded-[6px] border border-[var(--ink)] object-cover"
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 text-[13px] font-bold text-[var(--ink)]">
                        {video.title}
                      </p>
                      <p className="mt-0.5 text-[12px] text-[var(--muted)]">
                        {video.channelTitle}
                      </p>
                      <div className="mt-1.5 flex items-center gap-3 text-[12px] font-bold">
                        <button
                          type="button"
                          onClick={() => setActiveVideoId(video.videoId)}
                          className="inline-flex items-center gap-1 text-[var(--cocoa)] hover:underline"
                        >
                          <LuPlay size={14} aria-hidden="true" />
                          Watch here
                        </button>
                        <a
                          href={video.watchUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[var(--ink)] hover:underline"
                        >
                          YouTube
                          <LuExternalLink size={13} aria-hidden="true" />
                        </a>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {data?.suggestedLectures?.length > 0 && (
            <div className="space-y-2">
              <p className="text-[13px] font-bold text-[var(--ink)]">
                {data.videos?.length > 0
                  ? "More lecture searches"
                  : `YouTube lecture suggestions for ${topicName}`}
              </p>
              {data.message && !data.videos?.length && (
                <p className="text-[12px] text-[var(--muted)]">{data.message}</p>
              )}
              <div className="grid gap-2.5 md:grid-cols-3">
                {data.suggestedLectures.map((item) => (
                  <a
                    key={item.id}
                    href={item.watchUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="block rounded-[10px] border-2 border-[var(--ink)] bg-[#FFFDF6] p-3 transition hover:bg-[var(--tan)]"
                  >
                    <span className="nb-pill">{item.category}</span>
                    <p className="mt-1.5 text-[13px] font-bold text-[var(--ink)]">
                      {item.title}
                    </p>
                    <span className="mt-1.5 inline-flex items-center gap-1 text-[12px] font-bold text-[var(--cocoa)]">
                      Watch on YouTube
                      <LuExternalLink size={13} aria-hidden="true" />
                    </span>
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
