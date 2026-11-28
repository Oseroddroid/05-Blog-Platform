// Routeur : associe une URL + une méthode HTTP à un contrôleur.
// Préfixe ajouté dans app.js : /api/posts

import express from 'express';
import {
  getPosts,
  getPostById,
  createPost,
  updatePost,
  deletePost,
} from '../controllers/postController.js';
import { asyncHandler } from '../middleware/asyncHandler.js';

const router = express.Router();

// router.route('/') regroupe les deux verbes sur la même URL.
router.route('/').get(asyncHandler(getPosts)).post(asyncHandler(createPost));

// :id est un paramètre dynamique : /api/posts/665f... -> req.params.id
router
  .route('/:id')
  .get(asyncHandler(getPostById))
  .put(asyncHandler(updatePost))
  .delete(asyncHandler(deletePost));

export default router;
