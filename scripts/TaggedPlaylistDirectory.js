// scripts/TaggedPlaylistDirectory.js

const MODULE_ID = "playlist-tags";

function parseSearchQuery(query) {
    query = (query ?? "").trim();
    if (!query) return { tags: [], text: "" };

    const tagMatch = query.match(/@tag:([^\s]+)/i);
    let tags = [];

    if (tagMatch) {
        tags = tagMatch[1]
            .split(",")
            .map(t => t.trim())
            .filter(t => t.length > 0);
        const before = query.slice(0, tagMatch.index);
        const after = query.slice(tagMatch.index + tagMatch[0].length);
        query = (before + " " + after).trim();
    }

    return { tags, text: query };
}

export class TaggedPlaylistDirectory extends globalThis.PlaylistDirectory {
    _onSearchFilter(event, query, rgx, html) {
        const { tags, text } = parseSearchQuery(query);
        const tagsLower = tags.map(t => t.toLowerCase());
        const textLower = (text ?? "").toLowerCase();

        const root = html ?? this.element[0];
        if (!root) return;

        const list = root.querySelector(".directory-list") ?? root;

        const playlistHasVisibleSound = new Map();

        const getSoundForLi = li => {
            const soundId =
                li.dataset.soundId ||
                li.dataset.documentId ||
                li.dataset.entryId;
            if (!soundId) return { playlist: null, sound: null };

            const playlistLi = li.closest("li.playlist, li.directory-item");
            const playlistId =
                playlistLi?.dataset.entryId ||
                playlistLi?.dataset.documentId ||
                playlistLi?.dataset.playlistId;

            let playlist = playlistId ? game.playlists.get(playlistId) : null;
            let sound =
                playlist?.sounds?.get(soundId) ??
                playlist?.sounds?.find(s => s.id === soundId);

            if (!sound) {
                for (const p of game.playlists.contents) {
                    sound =
                        p.sounds?.get(soundId) ??
                        p.sounds?.find(s => s.id === soundId);
                    if (sound) {
                        playlist = p;
                        break;
                    }
                }
            }

            return { playlist, sound };
        };

        const soundLis = list.querySelectorAll("li.sound, li.playlist-sound");
        for (const li of soundLis) {
            let visible = true;

            const { playlist, sound } = getSoundForLi(li);
            if (!sound) {
                li.style.display = "";
                continue;
            }

            if (tagsLower.length > 0) {
                let soundTags = sound.getFlag(MODULE_ID, "tags") ?? [];
                if (!Array.isArray(soundTags)) soundTags = soundTags ? [soundTags] : [];
                const soundTagsLower = soundTags.map(t => String(t).toLowerCase());
                const hasAllTags = tagsLower.every(t => soundTagsLower.includes(t));
                visible = visible && hasAllTags;
            }

            if (visible && textLower) {
                const name = (sound.name ?? "").toLowerCase();
                visible = name.includes(textLower);
            }

            li.style.display = visible ? "" : "none";

            if (playlist) {
                const pid = playlist.id;
                if (visible) {
                    playlistHasVisibleSound.set(pid, true);
                } else if (!playlistHasVisibleSound.has(pid)) {
                    playlistHasVisibleSound.set(pid, false);
                }
            }
        }

        const playlistLis = list.querySelectorAll("li.playlist, li.directory-item");
        for (const pli of playlistLis) {
            const playlistId =
                pli.dataset.entryId ||
                pli.dataset.documentId ||
                pli.dataset.playlistId;
            const playlist = playlistId ? game.playlists.get(playlistId) : null;

            let visible = true;
            const hasVisibleSound = playlistHasVisibleSound.get(playlistId) ?? false;
            const playlistName = (playlist?.name ?? "").toLowerCase();

            if (tagsLower.length > 0) {
                visible = hasVisibleSound;
            }

            if (visible && textLower) {
                const playlistNameMatches = playlistName.includes(textLower);
                visible = playlistNameMatches || hasVisibleSound;
            }

            if (!tagsLower.length && !textLower) visible = true;

            pli.style.display = visible ? "" : "none";
        }
    }
}
