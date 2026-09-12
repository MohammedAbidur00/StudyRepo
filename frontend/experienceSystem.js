import { getAllUserNotes, getAllUserFlashcards, getAllUserDocuments } from './index'

const noteXPVal = 5; //1 note is worth 5xp
const flashcardXPVal = 5; //1 flashcard is worth 5xp
const documentXPVal = 25; // 1 document is woth 25xp

const studyXPVal30 = 50; //30 mins of study time is worth 50xp
const studyXPValFirst30 = 2 * studyXPVal30; //the first 30 mins of study time is worth 100xp

async function resetDailyMission() {

}

async function setDailyMission() {
    
}

async function checkDailyMission() {
    const notes = await getAllUserNotes();
    const flashcards = await getAllUserFlashcards();
    const documents = await getAllUserDocuments();
    const itemsCompleted = 0
    const noteCount = 0;
    const flashcardsCount = 0;
    const documentsCount = 0;
}

async function addXP() {

}