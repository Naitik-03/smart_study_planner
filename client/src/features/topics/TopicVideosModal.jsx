import { useEffect, useState } from "react";
import { LuExternalLink, LuX } from "react-icons/lu";
import { getTopicVideos } from "../../api/topicApi.js";
import { Alert } from "../../components/common/Alert.jsx";
import { IconButton } from "../../components/common/IconButton.jsx";
import { Spinner } from "../../components/common/Spinner.jsx";
import { getApiErrorMessage } from "../../utils/errorMessage.js";

export function TopicVideosModal({ topic, onClose }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [data, setData] = useState(null);

  useEffect(() => {
    if (!topic) return undefined;
    let active = true;
    setLoading(true);
    setError("");
    getTopicVideos(topic.id)
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError(getApiErrorMessage(err, "Unable to load study videos"));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [topic]);

  if (!topic) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(46,31,22,0.55)] px-4">
      <div className="notebook-sheet max-h-[85vh] w-full max-w-2xl overflow-y-auto border-2 border-[var(--ink)]">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="nb-h2">Study Videos: {topic.name}</h3>
            <p className="text-[12px] text-[var(--muted)]">
              {data ? `Source: ${data.source}` : "On-demand YouTube lookup (7-day cache)"}
            </p>
          </div>
          <IconButton icon={LuX} label="Close" variant="ghost" onClick={onClose} />
        </div>

        <div className="mt-4">
          {loading ? (
            <Spinner label="Fetching topic videos..." />
          ) : error ? (
            <Alert message={error} />
          ) : data?.videos?.length > 0 ? (
            <div className="grid gap-3 md:grid-cols-2">
              {data.videos.map((video) => (
                <a
                  key={video.videoId}
                  href={video.watchUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="plain-card block overflow-hidden p-0 transition hover:-translate-y-0.5"
                >
                  {video.thumbnailUrl && (
                    <img
                      src={video.thumbnailUrl}
                      alt={video.title}
                      className="h-36 w-full border-b-2 border-[var(--ink)] object-cover"
                    />
                  )}
                  <div className="p-3">
                    <p className="line-clamp-2 text-[14px] font-bold text-[var(--ink)]">
                      {video.title}
                    </p>
                    <p className="mt-1 text-[12px] text-[var(--muted)]">
                      {video.channelTitle}
                    </p>
                  </div>
                </a>
              ))}
            </div>
          ) : (
            <div className="plain-card p-5 text-center">
              <p className="text-[14px] text-[var(--ink)]">
                {data?.message || "No embedded videos cached for this topic yet."}
              </p>
              {data?.searchUrl && (
                <a
                  href={data.searchUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="nb-btn nb-btn-primary nb-btn-sm mt-3"
                >
                  Search YouTube for {topic.name}
                  <LuExternalLink size={15} aria-hidden="true" />
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
