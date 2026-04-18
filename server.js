import app from './src/server.js';

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Travel Explorer Backend running on port ${PORT}`);
});
