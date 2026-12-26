const express = require('express');
const auth = require('../middleware/auth');
const controller = require('../controllers/documentsController');
const router = express.Router();

router.use(auth);
router.get('/', controller.listDocuments);
router.post('/', controller.createDocument);
router.get('/:id', controller.getDocument);
router.put('/:id', controller.updateDocument);
router.delete('/:id', controller.deleteDocument);

module.exports = router;
