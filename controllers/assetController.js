const Asset = require('../models/Asset');
const converter = require('../utils/converter');
const path = require('path');

exports.createAsset = async (req, res) => {
  try {
    const userId = req.user?.id || req.query.userId;
    if (!userId) return res.status(401).json({ message: 'User ID required' });

    const { topic, title, assetType, url, content } = req.body;
    let fileUrl = '';
    let previewUrl = '';
    
    if (req.file) {
      fileUrl = '/uploads/' + req.file.filename;
      
      const ext = path.extname(req.file.originalname).toLowerCase();
      const isOfficeFile = ['.ppt', '.pptx', '.doc', '.docx', '.xls', '.xlsx'].includes(ext);
      
      if (isOfficeFile) {
          // Invoke the native Windows COM PDF converter
          const absoluteInput = path.join(__dirname, '../public/uploads/', req.file.filename);
          const absolutePdfPath = await converter.convertToPdf(absoluteInput);
          if (absolutePdfPath) {
              previewUrl = '/uploads/' + path.basename(absolutePdfPath);
          }
      }
    }

    const newAsset = new Asset({
      userId,
      topic,
      title,
      assetType,
      url,
      fileUrl,
      previewUrl,
      content
    });
    const asset = await newAsset.save();
    res.json(asset);
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
};

exports.deleteAsset = async (req, res) => {
  try {
    const userId = req.user?.id || req.query.userId;
    if (!userId) return res.status(401).json({ message: 'User ID required' });

    await Asset.findOneAndDelete({ _id: req.params.id, userId });
    res.json({ message: 'Asset deleted' });
  } catch (err) {
    res.status(500).send('Server error');
  }
};
