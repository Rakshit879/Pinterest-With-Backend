var express = require('express');
var router = express.Router();
const userModel = require("./users");
const postModel = require("./posts");
const passport = require("passport");
const localStrategy = require("passport-local");
const upload = require("./multer");

passport.use(new localStrategy(userModel.authenticate()));

router.get('/', function(req, res, next) {
  res.render("index",{nav:false});
});

router.get("/register",(req,res)=>{
  res.render("register",{nav:false});
})

router.get("/profile",isLoggedIn,async (req,res)=>{
  const user = await userModel.findOne({username:req.session.passport.user}).populate("posts");
  res.render("profile",{user,nav:true});
})

router.get("/add",isLoggedIn,async (req,res,next)=>{
  const user = await userModel.findOne({username:req.session.passport.user});
  res.render("add",{user,nav:true});
})

router.get("/logout",(req,res,next)=>{
  req.logOut(function(err){
    if(err)return next(err);
    res.redirect("/");
  })
})

router.get("/feed",isLoggedIn,async (req,res)=>{
  const user = await userModel.findOne({username:req.session.passport.user});
  const posts = await postModel.find();
  res.render("feed",{user,posts,nav:true});
})

router.post("/register",(req,res)=>{
  const data = new userModel({
    username:req.body.username,
    name:req.body.name,
    email:req.body.email,
    contact:req.body.contact,
  });
  userModel.register(data,req.body.password)
    .then(function(registeredUser){
      passport.authenticate("local")(req,res,function(){
        res.redirect("/profile");
      })
    })
})

router.post("/login",passport.authenticate("local",{
  successRedirect:"/profile",
  failureRedirect:"/"
}))

router.post("/fileupload",isLoggedIn,upload.single("image"),async (req,res)=>{
  const user = await userModel.findOne({username:req.session.passport.user});
  user.profileImage = req.file.filename;
  await user.save();
  res.redirect("/profile");
})

router.post("/createpost",isLoggedIn,upload.single("postimage"),async(req,res)=>{
  const user = await userModel.findOne({username:req.session.passport.user});
  const post = await postModel.create({
    user:user._id,
    title:req.body.title,
    description:req.body.description,
    image:req.file.filename
  });
  user.posts.push(post._id);
  await user.save();
  res.redirect("/profile");
})

function isLoggedIn(req,res,next){
  if(req.isAuthenticated()){
    return next();
  }
  res.redirect("/");
}

module.exports = router;
