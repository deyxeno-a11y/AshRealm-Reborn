// Extracted from online main/index.html: rebornMageSkills, first seven green skills.
// Catalog entries beyond the first two are display-only until their original mechanics are ported.
export const ORIGINAL_MAGE_SKILLS=Object.freeze([
  {
    "index": 0,
    "name": "Пепельная стрела",
    "description": "150% магического урона одной цели",
    "type": "Активное",
    "level": 1,
    "price": 100,
    "cooldown": 5,
    "mana": 8,
    "implemented": true
  },
  {
    "index": 1,
    "name": "Огненный вихрь",
    "description": "120% магического урона по 3 целям",
    "type": "Активное",
    "level": 1,
    "price": 200,
    "cooldown": 8,
    "mana": 15,
    "implemented": true
  },
  {
    "index": 2,
    "name": "Источник эфира",
    "description": "+15% максимальной маны",
    "type": "Пассивное",
    "level": 1,
    "price": 500,
    "cooldown": 0,
    "mana": 0,
    "implemented": false
  },
  {
    "index": 3,
    "name": "Поступь эфира",
    "description": "+10% скорости движения и каста на 60 сек.",
    "type": "Усиление",
    "level": 1,
    "price": 750,
    "cooldown": 60,
    "mana": 12,
    "implemented": false
  },
  {
    "index": 4,
    "name": "Жертвенный обряд",
    "description": "5% HP в обмен на 10% MP",
    "type": "Активное",
    "level": 1,
    "price": 1000,
    "cooldown": 20,
    "mana": 0,
    "implemented": false
  },
  {
    "index": 5,
    "name": "Рунный барьер",
    "description": "−10% получаемого урона на 30 сек.",
    "type": "Усиление",
    "level": 1,
    "price": 1500,
    "cooldown": 60,
    "mana": 15,
    "implemented": false
  },
  {
    "index": 6,
    "name": "Печать пламени",
    "description": "+10% магического урона на 5 минут",
    "type": "Усиление",
    "level": 1,
    "price": 2000,
    "cooldown": 60,
    "mana": 20,
    "implemented": false
  }
]);
