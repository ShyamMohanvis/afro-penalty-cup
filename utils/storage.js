// ============================================
// Afro Penalty Cup — Local Storage Wrapper
// ============================================

const STORAGE_KEY = 'afro_penalty_cup_save';

const DEFAULT_SAVE = {
    version: 1,
    difficulty: 'medium',
    soundVolume: 0.7,
    musicVolume: 0.5,
    wins: 0,
    losses: 0,
    draws: 0,
    totalGoals: 0,
    totalSaves: 0,
    tournamentsWon: 0,
    unlockedTeams: ['nigeria', 'ghana', 'senegal', 'egypt', 'cameroon', 'morocco', 'ivory_coast', 'south_africa'],
    achievements: [],
    statistics: {
        matchesPlayed: 0,
        penaltiesTaken: 0,
        penaltiesScored: 0,
        penaltiesSaved: 0,
        bestStreak: 0,
        currentStreak: 0
    }
};

/** Load save data from local storage */
export function loadSave() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
            const data = JSON.parse(raw);
            // Merge with defaults for forward-compat
            return { ...DEFAULT_SAVE, ...data, statistics: { ...DEFAULT_SAVE.statistics, ...(data.statistics || {}) } };
        }
    } catch (e) {
        console.warn('Failed to load save data:', e);
    }
    return { ...DEFAULT_SAVE };
}

/** Write save data to local storage */
export function writeSave(data) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
        return true;
    } catch (e) {
        console.warn('Failed to write save data:', e);
        return false;
    }
}

/** Update specific fields in save data */
export function updateSave(updates) {
    const current = loadSave();
    const merged = { ...current, ...updates };
    if (updates.statistics) {
        merged.statistics = { ...current.statistics, ...updates.statistics };
    }
    return writeSave(merged);
}

/** Reset save data to defaults */
export function resetSave() {
    return writeSave({ ...DEFAULT_SAVE });
}

/** Unlock a team */
export function unlockTeam(teamId) {
    const save = loadSave();
    if (!save.unlockedTeams.includes(teamId)) {
        save.unlockedTeams.push(teamId);
        writeSave(save);
    }
}

/** Record match result */
export function recordMatch(won, goalsScored, goalsSaved) {
    const save = loadSave();
    save.statistics.matchesPlayed++;
    save.totalGoals += goalsScored;
    save.totalSaves += goalsSaved;

    if (won) {
        save.wins++;
        save.statistics.currentStreak++;
        save.statistics.bestStreak = Math.max(save.statistics.bestStreak, save.statistics.currentStreak);
    } else {
        save.losses++;
        save.statistics.currentStreak = 0;
    }

    writeSave(save);
    return save;
}
